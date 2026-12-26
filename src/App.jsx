import React, { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { CATEGORIES, PAST, SHOP } from './data.js'
import { clock, isOld, longDate, shopTime } from './time.js'
import { START, clearMenu, firstMode, isOut, keepMode, loadMenu, online, saveMenu } from './store.js'
import { LiteCup, LitePan } from './Lite.jsx'
const Owner = lazy(() => import('./Owner.jsx')), Story = lazy(() => import('./Story.jsx'))

const still = matchMedia('(prefers-reduced-motion: reduce)').matches
const NUM = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'all twelve'], SIZES = ['Small', 'Medium', 'Large']
const LINKS = [['menu', 'This week'], ['cup', 'Your cup'], ['past', 'Bring it back'], ['visit', 'Visit']]
const $ = id => document.getElementById(id), topOf = e => e.getBoundingClientRect().top + scrollY
const glide = (y, far) => scrollTo({ top: y, behavior: still || far ? 'auto' : 'smooth' })
const go = id => { const e = $(id); if (e) glide(topOf(e)) }
const holdOf = e => e.firstElementChild.offsetHeight

async function copyText(t) {
  try { await navigator.clipboard.writeText(t); return true } catch { }
  const a = document.createElement('textarea'); a.value = t; a.setAttribute('readonly', ''); a.style.cssText = 'position:fixed;top:0;opacity:0'; document.body.append(a); a.select(); a.setSelectionRange(0, 999)
  let ok = false; try { ok = document.execCommand('copy') } catch { } a.remove(); return ok
}
function CopyButton({ text, children, done, line }) {
  const [msg, setMsg] = useState(''); useEffect(() => setMsg(''), [text])
  return <span className="copy"><button className={'btn' + (line ? ' line' : '')} onClick={async () => setMsg(await copyText(text) ? done : 'Copying is blocked here. Select the text above instead.')}>{children}</button><span aria-live="polite">{msg}</span></span>
}

// the shop's new sign, set in type
const Mark = () => <span className="mark" aria-hidden="true"><b>FRI</b><b>DAY</b></span>

export default function App() {
  const [mode, setMode] = useState(firstMode), lite = mode === 'lite'
  const [data, setData] = useState(loadMenu), items = data.items, old = isOld(data.on)
  const [owner, setOwner] = useState(location.hash === '#owner'), [sheet, setSheet] = useState(false), [story, setStory] = useState(false)
  const [now, setNow] = useState(shopTime), [lamp, setLamp] = useState(null), lit = lamp ?? now.open
  const [near, setNear] = useState(0), [cur, setCur] = useState(0), [past, setPastI] = useState(0), [tone, setTone] = useState('night')
  const [cup, setCup] = useState({ a: 7, b: 11, size: 1 }), [ready, setReady] = useState(false), [load, setLoad] = useState(0), [boot, setBoot] = useState(0)
  const cv = useRef(), st = useRef(), nav = useRef(), siteRef = useRef(), demoRef = useRef(), pickRaf = useRef(0), live = useRef({}); live.current = { items, cur, past, cup }

  useEffect(() => {
    const f = () => {
      if (document.hidden) return
      const n = shopTime()
      setNow(p => p.text === n.text && p.short === n.short && p.open === n.open && p.day === n.day && p.nextFriday === n.nextFriday && p.when === n.when ? p : n)
    }
    const t = setInterval(f, 30000); document.addEventListener('visibilitychange', f)
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', f) }
  }, [])
  useEffect(() => {
    const el = demoRef.current, site = siteRef.current; if (!el || !site || owner) return
    const set = () => { const h = Math.round(el.getBoundingClientRect().height); if (h > 0) site.style.setProperty('--demo', h + 'px') }
    set()
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(set) : null; ro?.observe(el)
    addEventListener('resize', set, { passive: true })
    return () => { ro?.disconnect(); removeEventListener('resize', set) }
  }, [owner])
  useEffect(() => { const f = () => { setOwner(location.hash === '#owner'); setSheet(false) }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, [])
  // a link such as …/#visit opens at that section
  useEffect(() => { const id = location.hash.slice(1); if (LINKS.some(l => l[0] === id)) requestAnimationFrame(() => glide(topOf($(id)), true)) }, [])

  // start the 3D once the lettering is ready; if it can't start, use the still pictures
  useEffect(() => {
    if (lite) { setReady(false); return }
    let dead = false; const c = cv.current
    const lost = e => { e.preventDefault(); setReady(false); st.current?.destroy(); st.current = null }, back = () => setBoot(n => n + 1)
    c.addEventListener('webglcontextlost', lost); c.addEventListener('webglcontextrestored', back)
    ;(async () => {
      try {
        const [{ Stage }] = await Promise.all([import('./gl/Stage.js'), Promise.race([Promise.all(['60px "Patrick Hand SC"', '800 60px "Nunito Sans"', '500 60px Barlow', '600 60px Barlow'].map(f => document.fonts.load(f))), new Promise(r => setTimeout(r, 2500))])])
        if (dead) return; const L = live.current, u = L.cup
        const s = await Stage.create(c, { still, menu: L.items, pan: L.items[L.cur], cup: [L.items[u.a], L.items[u.b], u.size], night: shopTime().night, onProgress: p => !dead && setLoad(p) })
        if (dead) { s.destroy(); return } st.current = s; s.onNear = setNear; setReady(true); if (__TEST__) window.__stage = s
      } catch (e) { if (dead) return; console.warn('Showing still pictures instead of 3D:', e.message); setMode('lite') }
    })()
    return () => { dead = true; c.removeEventListener('webglcontextlost', lost); c.removeEventListener('webglcontextrestored', back); st.current?.destroy(); st.current = null }
  }, [lite, boot])

  useEffect(() => { st.current?.setLights(lit ? 1 : .55) }, [lit, ready])
  useEffect(() => { st.current?.setMenu(items) }, [items, ready])
  useEffect(() => { st.current?.setCup(items[cup.a], items[cup.b], cup.size) }, [cup, items, ready])
  useEffect(() => { st.current?.setPast(past) }, [past, ready])
  useEffect(() => { if (ready && !owner) st.current?.ahead([...items.slice(cur + 1), ...items.slice(0, cur)].slice(0, st.current.front.m.max - 2)) }, [cur, items, ready, owner])

  // what the big pan holds, and the header colour, follow the scroll position
  useEffect(() => {
    if (owner) return
    const m = $('menu'), s = $('street'), hero = $('hero'), pastEl = $('past')
    if (!m || !s || !hero || !pastEl) return
    const pk = document.querySelector('.pick'), vw = pk?.nextElementSibling
    const toneEls = [...document.querySelectorAll('[data-tone]')]
    const overEls = ['cup', 'past', 'visit', 'end'].map($).filter(Boolean)
    const mqCup = matchMedia('(max-width:560px) and (max-aspect-ratio:1/1)')
    let id = 0, was = scrollY, up = false, mHold = holdOf(m), sHold = holdOf(s), lastUnder = -1, lastOp = -1
    const measure = () => { mHold = holdOf(m); sHold = holdOf(s) }
    const f = () => {
      id = 0
      // Batch ALL DOM reads first to avoid forced synchronous reflow
      const h = innerHeight, y = scrollY, mr = m.getBoundingClientRect(), br = s.getBoundingClientRect(), pr = pastEl.getBoundingClientRect()
      const under = pk && vw && mqCup.matches ? Math.max(0, Math.round(vw.getBoundingClientRect().bottom - pk.getBoundingClientRect().top)) : 0
      let t = 'night'
      for (let k = 0; k < toneEls.length; k++) if (toneEls[k].getBoundingClientRect().top <= 40) t = toneEls[k].dataset.tone
      let onId = null, onTop = 0
      for (let k = 0; k < overEls.length; k++) { const rt = overEls[k].getBoundingClientRect().top; if (rt <= 40) { onId = overEls[k].id; onTop = rt } }
      // Apply state & DOM writes after reads
      const i = lite ? live.current.cur : Math.min(11, Math.max(0, Math.floor(-mr.top / Math.max(1, mr.height - mHold) * 12)))
      if (!lite) setCur(i)
      st.current?.setPan(pr.top < h * .9 ? PAST[live.current.past] : live.current.items[i])
      if (pk && under !== lastUnder) { lastUnder = under; pk.style.setProperty('--under', under + 'px') }
      const sp = lite ? 0 : -br.top / Math.max(1, br.height - sHold), o = Math.min(1, Math.max(0, 1 - (sp - .04) / .13))
      if (o !== lastOp) { lastOp = o; hero.style.opacity = o; hero.style.visibility = o ? '' : 'hidden' }
      if (t === 'night' && sp > .5 && sp < 1.5) t = 'day'; if (sp > .1 && sp < .965) t += ' away'
      // over sections that scroll, the header steps aside going down and comes back on its own ground going up
      if (Math.abs(y - was) > 3) { up = y < was; was = y }
      if (onId && onTop < -14) t = (onId === 'past' ? t : onId === 'end' ? 'night' : 'day') + ' over-' + onId + (up ? '' : ' away')
      setTone(t)
    }
    const on = () => { id ||= requestAnimationFrame(f) }
    const onResize = () => { measure(); on() }
    f(); addEventListener('scroll', on, { passive: true }); addEventListener('resize', onResize, { passive: true })
    return () => { cancelAnimationFrame(id); removeEventListener('scroll', on); removeEventListener('resize', onResize) }
  }, [owner, past, items, ready, lite])

  useEffect(() => { const d = nav.current; if (!d) return; if (sheet && !d.open) d.showModal ? d.showModal() : d.setAttribute('open', ''); if (!sheet && d.open) d.close ? d.close() : d.removeAttribute('open') }, [sheet])

  const toFlavour = i => { const m = $('menu'); if (lite) { setCur(i); if (topOf(m) - scrollY > innerHeight * .5) go('menu'); return } glide(topOf(m) + (m.offsetHeight - holdOf(m)) * (i + .5) / 12, Math.abs(i - cur) > 5) }
  const dragOn = useMemo(() => { let s = null; const end = () => { s = null }; return { onPointerDown: e => { if (!st.current) return; s = [e.clientX, st.current.drag]; e.currentTarget.setPointerCapture?.(e.pointerId) }, onPointerMove: e => { if (s && st.current) { st.current.drag = Math.max(-1.2, Math.min(1.2, s[1] + (e.clientX - s[0]) * .007)); st.current.wake() } }, onPointerUp: end, onPointerCancel: end } }, [])
  const panAt = e => lite ? -1 : st.current?.pick(e.clientX, e.clientY) ?? -1
  const save = useCallback(async (next, on, key) => { const d = { items: next, on }, bad = await saveMenu(d, key); if (!bad) setData(d); return bad }, [])
  const reset = useCallback(() => { clearMenu(); setData(START) }, [])
  const openOwner = () => { location.hash = 'owner'; setOwner(true); scrollTo(0, 0) }
  const closeOwner = () => { history.replaceState(null, '', location.pathname + location.search); setOwner(false); setTimeout(() => { const m = $('menu'); m && glide(topOf(m), true) }, 60) }
  const swap = () => { const m = lite ? '3d' : 'lite'; keepMode(m); setLoad(0); setMode(m); scrollTo(0, 0) }

  // the cup never holds a flavour that is sold out
  const left = items.map((f, i) => i).filter(i => !isOut(items[i])), a = isOut(items[cup.a]) ? left.find(i => i !== cup.b) ?? cup.a : cup.a, b = isOut(items[cup.b]) ? left.find(i => i !== a) ?? cup.b : cup.b
  useEffect(() => { if (a !== cup.a || b !== cup.b) setCup(c => ({ ...c, a, b })) }, [a, b])
  const addToCup = i => setCup(c => c.a === i && c.b === i ? c : c.a === i ? { ...c, a: c.b } : c.b === i ? { ...c, b: c.a } : { ...c, a: c.b, b: i })
  const surprise = () => { const p = left.slice().sort(() => Math.random() - .5); if (p.length > 1) setCup(c => ({ ...c, a: p[0], b: p[1] })) }
  const A = items[cup.a], B = items[cup.b], one = cup.a === cup.b, names = one ? [A.name] : [A.name, B.name]
  const order = `${SIZES[cup.size]} cup, ${names.join(' + ')}`, ask = `Please bring back ${PAST[past].name}!`, fresh = old ? 0 : items.filter(f => f.isNew).length

  const canvas = lite ? null : <canvas key="stage" ref={cv} className={'stage' + (ready ? ' on' : '')} aria-hidden="true" />
  const cls = 'site' + (lite ? ' lite' : '')
  if (owner) return <div className={cls}>{canvas}<Suspense fallback={null}><Owner items={items} save={save} reset={reset} close={closeOwner} stage={st} ready={ready} lite={lite} dragOn={dragOn} online={online} /></Suspense></div>

  return <div ref={siteRef} className={cls}>
    {canvas}
    {!lite && !ready && <div className="loadbar" role="progressbar" aria-label="Loading the 3D shop" aria-valuemin="0" aria-valuemax="100" aria-valuenow={Math.round(load * 100)}><i style={{ transform: `scaleX(${.06 + load * .94})` }} /></div>}
    <a className="skip" href="#menu" onClick={e => { e.preventDefault(); go('menu'); setTimeout(() => document.querySelector('#menu button')?.focus({ preventScroll: true }), 50) }}>Skip to the flavours</a>
    <aside ref={demoRef} className="demo" aria-label="About this demo">Concept demo for Friday Ice Cream, designed by Mithil P. This is not the shop’s official website.</aside>
    <header className={'top ' + tone} style={/over-past/.test(tone) ? { background: PAST[past].bg } : undefined}>
      <a href="#street" className="word" onClick={e => { e.preventDefault(); glide(0) }} aria-label="Friday Ice Cream, back to the top"><Mark /></a>
      <nav aria-label="Page">{LINKS.map(([id, t]) => <a key={id} href={'#' + id} onClick={e => { e.preventDefault(); go(id) }}>{t}</a>)}</nav>
      <span className={'state' + (now.open ? ' open' : '')}>{now.short}</span>
      <button className="burger" aria-haspopup="dialog" aria-expanded={sheet} onClick={() => setSheet(true)}>Menu</button>
    </header>
    <dialog ref={nav} className="sheet" aria-label="Menu" onClose={() => setSheet(false)}>
      <button className="shut" onClick={() => setSheet(false)}>Close</button>
      <ul>{LINKS.map(([id, t]) => <li key={id}><a href={'#' + id} onClick={e => { e.preventDefault(); setSheet(false); requestAnimationFrame(() => go(id)) }}>{t}</a></li>)}</ul>
      <p>{now.text}</p>
      <div className="row"><a className="btn white" href={SHOP.maps} target="_blank" rel="noreferrer">Get directions</a><a className="btn line" href={SHOP.tel}>Call {SHOP.phone}</a></div>
    </dialog>

    <main>
      <section id="street" className="street" data-gl="street" data-tone="night" onClick={e => { if (!e.target.closest('a,button')) st.current?.tapMan(e.clientX, e.clientY) }}>
        <div className="hold">
          <div className="hero" id="hero">
            <h1>New flavours, every Friday.</h1>
            <div className="heroside">
              <p>Ice cream and gelato, freshly made in Saibaba Colony, Coimbatore.</p>
              <div className="row"><button className="btn white" onClick={() => go('menu')}>See the flavours</button><a className="btn line" href={SHOP.maps} target="_blank" rel="noreferrer">Get directions</a></div>
            </div>
            <div className="status">
              <dl><div><dt>Right now</dt><dd>{now.text}</dd></div><div><dt>Next new flavours</dt><dd>Friday {now.nextFriday}, {now.when}</dd></div></dl>
              {!lite && <button className="lamp" aria-pressed={lit} onClick={() => setLamp(!lit)}><i aria-hidden="true" />{lit ? 'Lights on' : 'Lights off'}</button>}
            </div>
          </div>
          {!lite && <p className="sr">Scroll to walk in through the gate. When the glass door opens, the man behind the counter waves and says hi.</p>}
        </div>
      </section>

      <section id="counter" className="counter" data-gl="counter" data-tone="day" aria-labelledby="ch" onClick={e => { const i = panAt(e); if (i >= 0) toFlavour(i) }} onPointerMove={e => { if (e.pointerType !== 'mouse' || lite || pickRaf.current) return; const el = e.currentTarget, x = e.clientX, y = e.clientY; pickRaf.current = requestAnimationFrame(() => { pickRaf.current = 0; el.style.cursor = (st.current?.pick(x, y) ?? -1) >= 0 ? 'pointer' : '' }) }}>
        <div className="hold">
          <div className="tag" onClick={e => e.stopPropagation()}>
            <h2 id="ch">Twelve flavours on the counter{fresh ? `, ${NUM[fresh]} of them new` : ''}</h2>
            {!lite && <p className="hand">{items[near].name}</p>}
            <div className="row"><button className="btn ink" onClick={() => lite ? go('menu') : toFlavour(near)}>{lite ? 'See all twelve' : 'See it close up'}</button>{!lite && (isOut(items[near]) ? <b>Sold out today</b> : items[near].isNew && !old && <b>New this week</b>)}</div>
          </div>
        </div>
      </section>

      <section id="menu" className="menu" data-gl="menu" data-tone="day" aria-labelledby="mh">
        <div className="hold">
          <div className="list">
            <h2 id="mh">{old ? `Last menu, from ${longDate(data.on)}` : `On the counter since ${longDate(data.on)}`}</h2>
            <div className="cats">{CATEGORIES.map((c, k) => { const own = items.map((f, i) => [f, i]).filter(([f]) => f.cat === k); return own.length ? <div className="cat" key={c}><h3>{c}</h3><ul>{own.map(([f, i]) => <li key={i}><button aria-pressed={i === cur} className={isOut(f) ? 'out' : ''} onClick={() => toFlavour(i)}><span>{f.name}</span>{f.isNew && !old && <sup aria-label=", new flavour">*</sup>}{isOut(f) && <small>Sold out today</small>}</button></li>)}</ul></div> : null })}</div>
            <p className="note">{fresh ? '* New flavours this week. ' : ''}Some have nuts, so ask at the counter if you have an allergy.</p>
          </div>
          <div className="view" data-gl="pan" role="img" aria-label={`Steel pan of ${items[cur].name} gelato`} {...dragOn}>{lite && <LitePan f={items[cur]} />}</div>
        </div>
      </section>

      <section id="cup" className="cup" data-gl="cupS" data-tone="day" aria-labelledby="uh">
        <div className="wrap">
          <div className="pick">
            <h2 id="uh">Two flavours fit in one cup</h2>
            <p>Tap any two and see them side by side before you order.</p>
            <div className="seg" role="group" aria-label="Cup size">{SIZES.map((s, i) => <button key={s} aria-pressed={cup.size === i} onClick={() => setCup(c => ({ ...c, size: i }))}>{s}</button>)}</div>
            <div className="chips" role="group" aria-label="Flavours">{items.map((f, i) => <button key={i} aria-pressed={cup.a === i || cup.b === i} disabled={isOut(f)} onClick={() => addToCup(i)}><i style={{ background: `linear-gradient(135deg, ${f.base} 50%, ${f.ripple || f.drizzle || f.deep} 50%)` }} aria-hidden="true" /><span>{f.name}{isOut(f) && ' (sold out)'}</span></button>)}</div>
            <p className="order" aria-live="polite">{order}</p>
            <div className="row">{!lite && ready ? <><button className="btn" onClick={() => setStory(true)}>Make a story picture</button><CopyButton line text={`My Friday order: ${order}`} done="Copied. Show it at the counter.">Copy my order</CopyButton></> : <CopyButton text={`My Friday order: ${order}`} done="Copied. Show it at the counter.">Copy my order</CopyButton>}<button className="btn line" onClick={surprise}>Surprise me</button></div>
          </div>
          <div className="view" data-gl="cup" role="img" aria-label={order} {...dragOn}>{lite && <LiteCup a={A} b={B} size={cup.size} />}</div>
        </div>
      </section>

      <section id="past" className="past" data-gl="past" data-tone={PAST[past].ink === '#fbe9d8' ? 'night' : 'day'} style={{ color: PAST[past].ink, ...(lite && { background: PAST[past].bg }) }} aria-labelledby="ph">
        <div className="wrap">
          <div className="view" data-gl="panPast" role="img" aria-label={`Steel pan of ${PAST[past].name} gelato`} {...dragOn}>{lite && <LitePan f={PAST[past]} />}</div>
          <div className="ask">
            <h2 id="ph">Missed one? Ask for it back</h2>
            <p>Flavours move on when Friday comes. Pick one you miss and see it again.</p>
            <div className="cards" role="group" aria-label="Past flavours">{PAST.map((f, i) => <button key={f.name} className="hand" aria-pressed={i === past} onClick={() => setPastI(i)}>{f.name}</button>)}</div>
            <p className="order">“{ask}”</p>
            <div className="row"><CopyButton text={ask} done="Copied. Paste it in a message to the shop.">Copy my request</CopyButton><a className="btn line" href={SHOP.instagram} target="_blank" rel="noreferrer">Open their Instagram</a></div>
          </div>
        </div>
      </section>

      <section id="visit" className="visit" data-gl="visit" data-tone="split" aria-labelledby="vh">
        <div className="scene" data-gl="shop" />
        <div className="info">
          <h2 id="vh">Look for the red sign</h2>
          <address>{SHOP.address.map(l => <span key={l}>{l}</span>)}</address>
          <p className="now">{now.text}</p>
          <table><tbody>
            <tr className={now.day === 1 ? 'today' : ''}><th scope="row">Monday</th><td>Closed</td></tr>
            <tr className={now.day !== 1 ? 'today' : ''}><th scope="row">Tuesday to Sunday</th><td>{clock(SHOP.opens)} to {clock(SHOP.closes)}</td></tr>
            <tr><th scope="row">Phone</th><td><a href={SHOP.tel}>{SHOP.phone}</a></td></tr>
            <tr><th scope="row">Google rating</th><td>{SHOP.rating} from {SHOP.reviews} reviews</td></tr>
          </tbody></table>
          <div className="row"><a className="btn white" href={SHOP.maps} target="_blank" rel="noreferrer">Get directions</a><a className="btn line" href={SHOP.instagram} target="_blank" rel="noreferrer">Instagram</a></div>
        </div>
      </section>
    </main>
    <footer id="end">
      <div className="ftop"><div><h2>For the shop: change the counter yourself</h2><p>Type a flavour, pick its colour and topping, and the website makes the pan.</p></div><button className="btn white" onClick={openOwner}>Open the Friday form</button></div>
      <p className="fine">Concept demo by Mithil P, Coimbatore. The menu comes from Friday’s Instagram story of 25 December 2026. Hours, phone and rating come from its Google listing on 26 December 2026. Past flavours are ones that customers or the shop have named online. The building is drawn from photos of the shop, the gelato is an artist’s impression, and the man behind the counter is a cartoon, not a portrait of anyone.</p>
      <button className="plain" onClick={swap}>{lite ? 'Switch to the 3D version' : 'Slow phone? Switch to the light version'}</button>
    </footer>
    {story && <Suspense fallback={null}><Story stage={st.current} names={names} size={SIZES[cup.size]} close={() => setStory(false)} /></Suspense>}
  </div>
}
