// Cloudflare Worker: serves the website and keeps the menu, so the owner's form reaches every customer.
const HEX = /^#[0-9a-f]{6}$/i, TOPS = ['nuts', 'pista', 'cherries', 'raspberries', 'blueberries', 'crumbs', 'brownie', 'curls', 'white', 'peel']
const say = (status, text) => new Response(JSON.stringify({ message: text }), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } })
const hash = async t => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))
async function same(a, b) { const [x, y] = await Promise.all([hash(a), hash(b)]); let d = 0; for (let i = 0; i < 32; i++) d |= x[i] ^ y[i]; return d === 0 }

// keep only known fields, so nothing unexpected can be stored
function clean(d) {
  if (!d || !/^\d{4}-\d\d-\d\d$/.test(d.on) || !Array.isArray(d.items) || d.items.length !== 12) return null
  const hex = v => HEX.test(v) ? v.toLowerCase() : undefined, num = (v, max) => Number.isFinite(v) ? Math.min(max, Math.max(0, v)) : undefined, items = []
  for (const f of d.items) {
    const name = typeof f?.name === 'string' ? f.name.trim().slice(0, 40) : ''
    if (!name || !hex(f.base) || !hex(f.deep) || !Number.isInteger(f.shape) || f.shape < 0 || f.shape > 4 || ![0, 1, 2].includes(f.cat)) return null
    items.push({ name, cat: f.cat, shape: f.shape, base: hex(f.base), deep: hex(f.deep), ripple: hex(f.ripple), rip: num(f.rip, 1), drizzle: hex(f.drizzle), drz: num(f.drz, 1), fleck: hex(f.fleck), flk: num(f.flk, 1), top: TOPS.includes(f.top) ? f.top : undefined, n: num(f.n, 150), top2: TOPS.includes(f.top2) ? f.top2 : undefined, n2: num(f.n2, 150), isNew: f.isNew === true || undefined, out: /^\d{4}-\d\d-\d\d$/.test(f.out) ? f.out : undefined })
  }
  return { on: d.on, items }
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url)
    if (url.pathname === '/api/menu') {
      if (!env.MENU) return req.method === 'GET' ? new Response('{}', { headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } }) : req.method === 'PUT' ? say(503, 'Menu storage is not configured yet') : say(405, 'Use GET or PUT')
      if (req.method === 'GET') return new Response(await env.MENU.get('menu') || '{}', { headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } })
      if (req.method !== 'PUT') return say(405, 'Use GET or PUT')
      if (!env.OWNER_KEY) return say(500, 'Set OWNER_KEY first')
      // five wrong passwords from one address, then a pause
      const who = 'try:' + (req.headers.get('cf-connecting-ip') || 'local'), tries = +(await env.MENU.get(who) || 0)
      if (tries >= 5) return say(429, 'Too many tries')
      if (!await same((req.headers.get('authorization') || '').replace(/^Bearer /, ''), env.OWNER_KEY)) { try { await env.MENU.put(who, String(tries + 1), { expirationTtl: 60 }) } catch { } return say(401, 'Wrong password') }
      const body = await req.text(); if (body.length > 12000) return say(413, 'Too big')
      let d = null; try { d = clean(JSON.parse(body)) } catch { } if (!d) return say(400, 'Something in the menu is missing')
      await env.MENU.put('menu', JSON.stringify(d)); return say(200, 'Saved')
    }
    const res = await env.ASSETS.fetch(req)
    if (!env.MENU || !(res.headers.get('content-type') || '').includes('text/html')) return res
    // put the current menu straight into the page: no second request, no flash of an old menu
    const menu = (await env.MENU.get('menu', { cacheTtl: 60 }) || '{}').replace(/</g, '\\u003c')
    const out = new HTMLRewriter().on('head', { element(e) { e.append(`<script>window.FRIDAY_MENU=${menu}</script>`, { html: true }) } }).transform(res)
    const h = new Response(out.body, out); h.headers.set('cache-control', 'no-cache'); return h
  },
}
