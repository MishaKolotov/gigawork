import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import { env } from '@/lib/env';
import * as schema from './schema';

export function db() {
  return drizzle(neon(env().DATABASE_URL), { schema });
}
