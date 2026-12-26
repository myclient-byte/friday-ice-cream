// The shop's sign, set in an open font that is close to theirs. Swap in the owner's logo file here when you have it.
export const RED = '#f4280e'
export function logo(x, cx, cy, s, { bg = RED, ink = '#fff' } = {}) {
  x.save(); x.translate(cx - s / 2, cy - s / 2); if (bg) { x.fillStyle = bg; x.fillRect(0, 0, s, s) }
  x.fillStyle = ink; x.textAlign = 'left'; x.textBaseline = 'alphabetic'
  const line = (t, px, y, w) => { x.font = `800 ${px}px "Nunito Sans", sans-serif`; const k = w / x.measureText(t).width; x.save(); x.translate(s * .172, y); x.scale(k, 1); x.fillText(t, 0, 0); x.restore() }
  line('FRI', s * .312, s * .372, s * .475); line('DAY', s * .312, s * .648, s * .635); line('ice cream', s * .152, s * .848, s * .645); x.restore()
}
