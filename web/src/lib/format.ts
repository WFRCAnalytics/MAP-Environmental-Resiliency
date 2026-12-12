import type { Project } from './types';

/** "from 2100 South to 5400 South", or an empty string when the source has no end points. */
export const fromTo = (p: Project) => (p.from && p.to ? `from ${p.from} to ${p.to}` : '');

/** Project cost as shown on chips: $8.9M, $550K. Costs are stored in dollars. */
export function money(v: number | null): string {
  if (v == null || v <= 0) return '';
  if (v >= 1e9) return '$' + (v / 1e9).toFixed(2) + 'B';
  if (v >= 1e6) return '$' + (v / 1e6).toFixed(v >= 1e7 ? 0 : 1) + 'M';
  return '$' + Math.round(v / 1e3) + 'K';
}
