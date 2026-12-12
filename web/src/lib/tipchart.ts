/** A small donut for the map tooltip: the share of a project's length in each class, with the hovered piece's class drawn thicker (same colors, so the legend matches). */
export function donutSvg(feet: ArrayLike<number>, active: number, colors: readonly string[], size = 84): string {
  const total = Array.from(feet).reduce((a, b) => a + b, 0);
  if (total <= 0) return '';
  const r = size / 2 - 7, c = 2 * Math.PI * r, mid = size / 2;
  let acc = 0, out = '';
  const arc = (b: number, w: number, op: number) => {
    const len = (feet[b] / total) * c, off = -acc;
    return `<circle cx="${mid}" cy="${mid}" r="${r}" fill="none" stroke="${colors[b]}" stroke-width="${w}" stroke-opacity="${op}" stroke-dasharray="${Math.max(len - 1.2, 0.01)} ${c}" stroke-dashoffset="${off}" transform="rotate(-90 ${mid} ${mid})"/>`;
  };
  out += `<circle cx="${mid}" cy="${mid}" r="${r}" fill="none" stroke="var(--surface-2)" stroke-width="9"/>`;
  for (let b = 0; b < 6; b++) { if (feet[b] > 0 && b !== active) out += arc(b, 8, 1); acc += (feet[b] / total) * c; }
  acc = 0;
  for (let b = 0; b < 6; b++) { if (b === active && feet[b] > 0) out += arc(b, 15, 1); acc += (feet[b] / total) * c; }
  return `<svg class="donut" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true">${out}</svg>`;
}
