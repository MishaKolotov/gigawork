import type { CvExperience } from './types';

export type CvFacts = {
  name: string;
  title: string;
  location: string;
  email: string;
  phone?: string;
  linkedin?: string;
  github?: string;
  education: string;
  languages: string;
  companies: string[];
};

/**
 * Parse immutable identity/contact facts from a base CV markdown string.
 * Pure function — never throws, never does IO.
 */
export function parseCvFacts(baseCv: string): CvFacts {
  try {
    const lines = baseCv.split('\n');

    // Helper: extract `- **Label:** value` lines
    const extractLabel = (label: string): string => {
      const re = new RegExp(`^-\\s+\\*\\*${label}:\\*\\*\\s+(.+)$`);
      for (const line of lines) {
        const m = line.match(re);
        if (m) return m[1].trim();
      }
      return '';
    };

    const name = extractLabel('Name');
    const title = extractLabel('Title');
    const location = extractLabel('Location');
    const email = extractLabel('Email');
    const rawPhone = extractLabel('Phone');
    const rawLinkedin = extractLabel('LinkedIn');
    const rawGithub = extractLabel('GitHub');

    // Languages (spoken) line
    const langRe = /^-\s+\*\*Languages \(spoken\):\*\*\s+(.+)$/;
    let languages = '';
    for (const line of lines) {
      const m = line.match(langRe);
      if (m) { languages = m[1].trim(); break; }
    }

    // Education: find ## Education heading, then next non-empty content line; strip **
    let education = '';
    let inEducation = false;
    for (const line of lines) {
      if (/^##\s+Education/.test(line)) { inEducation = true; continue; }
      if (inEducation) {
        if (/^##\s/.test(line)) break; // next section
        const stripped = line.trim();
        if (stripped) {
          education = stripped.replace(/\*\*/g, '').trim();
          break;
        }
      }
    }

    // Companies: lines matching `### SomeName — ` (em dash)
    const companyRe = /^###\s+(.+?)\s+—\s/;
    const companies: string[] = [];
    for (const line of lines) {
      const m = line.match(companyRe);
      if (m) companies.push(m[1].trim());
    }

    return {
      name,
      title,
      location,
      email,
      phone: rawPhone || undefined,
      linkedin: rawLinkedin || undefined,
      github: rawGithub || undefined,
      education,
      languages,
      companies,
    };
  } catch {
    return {
      name: '',
      title: '',
      location: '',
      email: '',
      education: '',
      languages: '',
      companies: [],
    };
  }
}

/**
 * Parse all work-history roles from a base CV markdown string.
 * Returns roles in document order (newest-first). Never throws.
 */
export function parseCvExperience(baseCv: string): CvExperience[] {
  try {
    if (!baseCv) return [];

    const lines = baseCv.split('\n');

    // Find the ## Work History section
    let inWorkHistory = false;
    const roles: CvExperience[] = [];
    let current: CvExperience | null = null;

    for (const line of lines) {
      // Detect ## Work History
      if (/^##\s+Work History/.test(line)) {
        inWorkHistory = true;
        continue;
      }
      // Stop at next ## section (not ###)
      if (inWorkHistory && /^##\s/.test(line) && !/^###\s/.test(line)) {
        break;
      }
      if (!inWorkHistory) continue;

      // ### Company — Title heading
      const headingMatch = line.match(/^###\s+(.+?)\s+—\s+(.+)$/);
      if (headingMatch) {
        if (current) roles.push(current);
        current = {
          company: headingMatch[1].trim(),
          title: headingMatch[2].trim(),
          period: '',
          location: undefined,
          bullets: [],
        };
        continue;
      }
      if (!current) continue;

      // Italic meta line *A · B · C...*  (only the first one after the heading)
      if (current.period === '') {
        const metaMatch = line.match(/^\*(.+)\*$/);
        if (metaMatch) {
          const segments = metaMatch[1].split(' · ').map((s) => s.trim()).filter(Boolean);
          // period = first segment
          current.period = segments[0] ?? '';
          // location = first non-empty, non-"contract" segment after the period
          for (let i = 1; i < segments.length; i++) {
            if (segments[i] && segments[i].toLowerCase() !== 'contract') {
              current.location = segments[i];
              break;
            }
          }
          continue;
        }
      }

      // Bullet lines
      if (line.startsWith('- ')) {
        current.bullets.push(line.slice(2));
      }
      // Non-bullet paragraph lines are ignored (intro sentences)
    }

    if (current) roles.push(current);
    return roles;
  } catch {
    return [];
  }
}
