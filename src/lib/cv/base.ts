import { readFileSync } from 'node:fs';
import { join } from 'node:path';

let cached: string | undefined;

export function loadBaseCv(): string {
  if (!cached) cached = readFileSync(join(process.cwd(), 'cv-base.md'), 'utf8');
  return cached;
}
