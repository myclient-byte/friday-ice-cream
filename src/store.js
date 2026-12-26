// Where the menu comes from: the server if there is one, then this browser, then the built-in menu.
import { MENU, SHAPES } from './data.js'
import { today } from './time.js'
const KEY = 'friday-menu-v1', HEX = /^#[0-9a-f]{6}$/i
export const START = { on: '2026-12-25', items: MENU }
export const online = !!window.FRIDAY_MENU // set by the server in /worker
const good = d => d && Array.isArray(d.items) && d.items.length === 12 && d.items.every(f => f && typeof f.name === 'string' && f.name.trim() && HEX.test(f.base) && HEX.test(f.deep) && SHAPES[f.shape]) && /^\d{4}-\d\d-\d\d$/.test(d.on)
export function loadMenu() {
  if (online) return good(window.FRIDAY_MENU) ? window.FRIDAY_MENU : START
  try { const d = JSON.parse(localStorage.getItem(KEY)); if (d && !d.on) d.on = START.on; if (good(d)) return d } catch { }
  return START
}
export async function saveMenu(d, key) {
  if (!online) { try { localStorage.setItem(KEY, JSON.stringify(d)) } catch { } return '' }
  try {
    const r = await fetch('/api/menu', { method: 'PUT', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + key }, body: JSON.stringify(d) })
    return r.ok ? '' : r.status === 401 ? 'That password is not right.' : r.status === 429 ? 'Too many tries. Wait a minute, then try again.' : 'The server could not save this. Try again.'
  } catch { return 'No connection. Your changes are still here, so try again.' }
}
export function clearMenu() { try { localStorage.removeItem(KEY) } catch { } }
export const isOut = f => f.out === today()

// 3D or the light version with still pictures
const MODE = 'friday-3d'
export function firstMode() {
  let m = null; try { m = localStorage.getItem(MODE) } catch { }
  if (m === 'off') return 'lite'
  const c = document.createElement('canvas'), gl = c.getContext('webgl2'); if (!gl) return 'lite'
  const x = gl.getExtension('WEBGL_debug_renderer_info'), name = String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); gl.getExtension('WEBGL_lose_context')?.loseContext()
  if (m === 'on' || __TEST__) return '3d'
  // no graphics chip, very little memory, or data saver switched on
  return /swiftshader|llvmpipe|software|basic render/i.test(name) || navigator.deviceMemory <= 1 || navigator.connection?.saveData ? 'lite' : '3d'
}
export const keepMode = m => { try { localStorage.setItem(MODE, m === 'lite' ? 'off' : 'on') } catch { } }
