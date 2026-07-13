import { readFileSync } from 'node:fs';
import { join } from 'node:path';

let cached: string | undefined;

export function loadProfile(): string {
  if (!cached) {
    cached = readFileSync(join(process.cwd(), 'profile.md'), 'utf8');
  }
  return cached;
}
