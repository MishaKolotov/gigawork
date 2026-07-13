export type CvExperience = {
  company: string;
  title: string;
  period: string;
  location?: string;
  bullets: string[];
};
export type CvProject = { name: string; description: string };
export type TailoredCv = {
  name: string;
  title: string;
  location: string;
  email: string;
  phone?: string;
  linkedin?: string;
  github?: string;
  /** 3 short proof-points of direct fit for the target role, shown as an accented block at the top. */
  highlights?: string[];
  summary: string;
  skills: string[];
  experience: CvExperience[];
  projects: CvProject[];
  education: string;
  languages: string;
};
export type TailoredApplication = { cv: TailoredCv; coverLetter: string };
