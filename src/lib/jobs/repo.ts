import { eq } from 'drizzle-orm';
import { db } from '@/lib/db/client';
import { jobs, blockedCompanies, settings } from '@/lib/db/schema';
import { normalizeCompany, normalizeKey } from './normalize';
import type { RawJob } from './types';

const CHUNK_SIZE = 100;

function chunk<T>(arr: T[], size: number): T[][] {
  const result: T[][] = [];
  for (let i = 0; i < arr.length; i += size) {
    result.push(arr.slice(i, i + size));
  }
  return result;
}

export async function insertJobs(raw: RawJob[]): Promise<number> {
  if (raw.length === 0) return 0;

  // Build rows and dedupe in-memory by normKey and by source+externalId (keep first)
  const seenNormKeys = new Set<string>();
  const seenSourceExtIds = new Set<string>();
  const rows: (typeof jobs.$inferInsert)[] = [];

  for (const j of raw) {
    const normKey = normalizeKey(j.company, j.title);
    const sourceExtId = `${j.source}::${j.externalId}`;

    if (seenNormKeys.has(normKey) || seenSourceExtIds.has(sourceExtId)) {
      continue;
    }
    seenNormKeys.add(normKey);
    seenSourceExtIds.add(sourceExtId);

    rows.push({
      source: j.source,
      externalId: j.externalId,
      normKey,
      company: j.company,
      title: j.title,
      url: j.url,
      salary: j.salary ?? null,
      location: j.location ?? null,
      rawText: `${j.title}\n${j.company}\n${j.location ?? ''}\n${j.salary ?? ''}\n${j.description}`,
    });
  }

  if (rows.length === 0) return 0;

  // Insert in chunks to keep neon-http request size sane
  let total = 0;
  for (const batch of chunk(rows, CHUNK_SIZE)) {
    const inserted = await db()
      .insert(jobs)
      .values(batch)
      .onConflictDoNothing()
      .returning({ id: jobs.id });
    total += inserted.length;
  }

  return total;
}

export async function getJobsByStatus(status: string, limit: number) {
  return db().select().from(jobs).where(eq(jobs.status, status)).limit(limit);
}

export async function getJob(id: number) {
  const [row] = await db().select().from(jobs).where(eq(jobs.id, id));
  return row;
}

export async function updateJob(id: number, patch: Partial<typeof jobs.$inferInsert>) {
  await db().update(jobs).set(patch).where(eq(jobs.id, id));
}

export async function isBlocked(company: string): Promise<boolean> {
  const [row] = await db()
    .select()
    .from(blockedCompanies)
    .where(eq(blockedCompanies.company, normalizeCompany(company)));
  return !!row;
}

export async function blockCompany(company: string): Promise<void> {
  await db()
    .insert(blockedCompanies)
    .values({ company: normalizeCompany(company) })
    .onConflictDoNothing();
}

export async function getSetting(key: string): Promise<string | undefined> {
  const [row] = await db().select().from(settings).where(eq(settings.key, key));
  return row?.value;
}

export async function setSetting(key: string, value: string): Promise<void> {
  await db()
    .insert(settings)
    .values({ key, value })
    .onConflictDoUpdate({ target: settings.key, set: { value } });
}

export async function isPaused(): Promise<boolean> {
  return (await getSetting('paused')) === 'true';
}

export async function getThreshold(): Promise<number> {
  return Number((await getSetting('threshold')) ?? '60');
}
