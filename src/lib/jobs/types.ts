export type RawJob = {
  source: string;
  externalId: string;
  company: string;
  title: string;
  url: string;
  salary?: string;
  location?: string;
  remote: boolean;
  b2b: boolean;
  description: string;
};

export type JobSource = {
  name: string;
  fetchJobs(): Promise<RawJob[]>;
};
