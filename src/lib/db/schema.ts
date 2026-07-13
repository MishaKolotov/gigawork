import {
  pgTable, serial, text, integer, timestamp, uniqueIndex,
} from 'drizzle-orm/pg-core';

export const jobs = pgTable(
  'jobs',
  {
    id: serial('id').primaryKey(),
    source: text('source').notNull(),
    externalId: text('external_id').notNull(),
    normKey: text('norm_key').notNull(),
    company: text('company').notNull(),
    title: text('title').notNull(),
    url: text('url').notNull(),
    salary: text('salary'),
    location: text('location'),
    rawText: text('raw_text').notNull(),
    summary: text('summary'),
    matchScore: integer('match_score'),
    vibeScore: integer('vibe_score'),
    matchReasons: text('match_reasons'),
    redFlags: text('red_flags'), // JSON-строка массива
    status: text('status').notNull().default('new'),
    tgMessageId: integer('tg_message_id'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('jobs_source_external_id').on(t.source, t.externalId),
    uniqueIndex('jobs_norm_key').on(t.normKey),
  ],
);

export const blockedCompanies = pgTable('blocked_companies', {
  company: text('company').primaryKey(), // нормализованное имя
});

export const settings = pgTable('settings', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
});
