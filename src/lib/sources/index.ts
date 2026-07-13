import type { JobSource } from '@/lib/jobs/types';
import { justjoinSource } from './justjoin';
import { nofluffSource } from './nofluffjobs';
import { remoteokSource } from './remoteok';
import { wwrSource } from './weworkremotely';
import { remotiveSource } from './remotive';
import { himalayasSource } from './himalayas';
import { hnSource } from './hn';
import { musicSource } from './music';
import { aiSource } from './ai';

export const sources: JobSource[] = [
  justjoinSource,
  nofluffSource,
  remoteokSource,
  wwrSource,
  remotiveSource,
  himalayasSource,
  hnSource,
  musicSource,
  aiSource,
];
