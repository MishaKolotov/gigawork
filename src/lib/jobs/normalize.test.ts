import { describe, it, expect } from 'vitest';
import { normalizeKey, normalizeCompany } from '@/lib/jobs/normalize';

describe('normalizeKey', () => {
  it('is case/punctuation-insensitive', () => {
    expect(normalizeKey('Acme Sp. z o.o.', 'Senior  React Dev!')).toBe(
      normalizeKey('ACME sp z o.o', 'senior react dev'),
    );
  });
});

describe('normalizeCompany', () => {
  it('strips legal suffixes and case', () => {
    expect(normalizeCompany('Acme Sp. z o.o.')).toBe('acme');
    expect(normalizeCompany('Acme GmbH')).toBe('acme');
  });
});
