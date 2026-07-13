const LEGAL_SUFFIXES = /\b(sp\.?\s*z\s*o\.?\s*o\.?|gmbh|inc\.?|ltd\.?|llc|s\.?a\.?|b\.?v\.?)\b/gi;

export function normalizeCompany(company: string): string {
  return company
    .toLowerCase()
    .replace(LEGAL_SUFFIXES, ' ')
    .replace(/[^a-z0-9а-яё]+/gi, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

export function normalizeKey(company: string, title: string): string {
  const t = title.toLowerCase().replace(/[^a-z0-9а-яё]+/gi, ' ').trim().replace(/\s+/g, ' ');
  return `${normalizeCompany(company)}::${t}`;
}
