/** Accept local Ethiopian mobile numbers (09/07) or international +251 format. */
export function normalizeEthiopianPhone(input: string): string | null {
  const compact = input.replace(/[\s()-]/g, '');
  if (/^0[79]\d{8}$/.test(compact)) return `+251${compact.slice(1)}`;
  if (/^\+251[79]\d{8}$/.test(compact)) return compact;
  return null;
}
