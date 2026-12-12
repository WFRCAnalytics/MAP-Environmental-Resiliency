/** The tooltip: one shared element, filled by pointer events on [data-tip] and by the map. */
export const tip = $state({ show: false, html: '', x: 0, y: 0, plain: true });

export function showTip(html: string, x: number, y: number, plain = false) {
  tip.html = html; tip.x = x; tip.y = y; tip.plain = plain; tip.show = true;
}
export function hideTip() { tip.show = false; }

export const toastState = $state({ show: false, text: '' });
let toastTimer: ReturnType<typeof setTimeout>;
export function toast(text: string) {
  toastState.text = text; toastState.show = true;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (toastState.show = false), 2600);
}
