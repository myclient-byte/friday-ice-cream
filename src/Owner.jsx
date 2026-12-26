import React, { useEffect, useMemo, useState } from 'react'
import { CATEGORIES, MENU, PALETTE, SAUCES, SHAPES, TOPPINGS, deepOf } from './data.js'
import { lastFriday, today } from './time.js'
import { LitePan } from './Lite.jsx'

const COUNT = { nuts: 90, pista: 80, cherries: 9, raspberries: 9, blueberries: 20, crumbs: 34, brownie: 50, curls: 56, white: 56, peel: 26 }
const DRAFT = 'friday-draft-v1'
const icons = { Peaks: 'M3 19 8 8l3 6 3-9 3 8 2-3 2 9z', Swirl: 'M4 18c0-4 4-5 8-5s6-2 6-4-3-4-6-4-5 2-5 3.5 2 2.5 4.5 2.500M4 18h17', Folds: 'M3 19c1-8 4-11 6-11s0 8 2 8 3-9 5-9 0 8 2 8 2-3 3-3v7z', Ribbon: 'M3 9c3-3 6-3 9 0s6 3 9 0M3 14c3-3 6-3 9 0s6 3 9 0M3 19c3-3 6-3 9 0s6 3 9 0', Mound: 'M3 19c0-8 4-12 9-12s9 4 9 12z' }

export default function Owner({ items, save, reset, close, stage, ready, lite, dragOn, online }) {
  const [list, setList] = useState(() => { try { const d = JSON.parse(localStorage.getItem(DRAFT)); if (d?.length === 12) return d } catch { } return items })
  const [i, setI] = useState(0), [err, setErr] = useState(''), [msg, setMsg] = useState(''), [sure, setSure] = useState(false), [busy, setBusy] = useState(false), [key, setKey] = useState(''), f = list[i]
  const dirty = useMemo(() => JSON.stringify(list) !== JSON.stringify(items), [list, items])
  const put = p => { setMsg(''); setSure(false); setErr(''); setList(l => { const n = l.map((x, k) => k === i ? { ...x, ...p } : x); try { localStorage.setItem(DRAFT, JSON.stringify(n)) } catch { } return n }) }
  useEffect(() => { const t = setTimeout(() => stage.current?.setPan({ ...f, name: f.name || ' ' }), 120); return () => clearTimeout(t) }, [f, ready])
  const topName = Object.keys(TOPPINGS).find(k => TOPPINGS[k] === (f.top || null)) || 'None'
  const sauceName = Object.keys(SAUCES).find(k => SAUCES[k] === (f.drizzle || null)) || 'None'
  const ripName = f.ripple ? Object.keys(SAUCES).find(k => SAUCES[k] === f.ripple) || 'Keep as it is' : 'None'
  const drop = () => { try { localStorage.removeItem(DRAFT) } catch { } }
  const publish = async () => {
    const bad = list.findIndex(x => !x.name.trim()); if (bad >= 0) { setI(bad); setErr('Type a flavour name first.'); document.getElementById('fname')?.focus(); return }
    if (online && !key) { setMsg('Type the shop password first.'); document.getElementById('fkey')?.focus(); return }
    setBusy(true); const no = await save(list.map(x => ({ ...x, name: x.name.trim() })), lastFriday(), key); setBusy(false); if (no) { setMsg(no); return } drop(); setMsg('It’s on the counter.')
  }
  return <main className="owner">
    <div className="oview" data-gl="owner" role="img" aria-label={`Preview of ${f.name || 'the pan'}`} {...dragOn}>{lite && <LitePan f={f} eager />}</div>
    <div className="oform">
      <button className="back" onClick={close}>Back to the website</button>
      <h1>The Friday form</h1>
      <p>Pick a pan, change it, then put it on the counter. The menu, the counter and the 3D pans all update together.</p>
      <div className="slots" role="group" aria-label="Pans">{list.map((x, k) => <button key={k} aria-pressed={k === i} onClick={() => { setI(k); setErr('') }}><i style={{ background: x.base }} aria-hidden="true" />{x.name || 'Empty'}</button>)}</div>

      <label htmlFor="fname">Flavour name</label>
      <input id="fname" value={f.name} maxLength={40} aria-describedby="ferr" onChange={e => put({ name: e.target.value })} /><span id="ferr" className="err" aria-live="polite">{err}</span>

      <div className="two">
        <div><label htmlFor="fcat">Section</label><select id="fcat" value={f.cat} onChange={e => put({ cat: +e.target.value })}>{CATEGORIES.map((c, k) => <option key={c} value={k}>{c}</option>)}</select></div>
        <div><label htmlFor="fnew" className="check"><input id="fnew" type="checkbox" checked={!!f.isNew} onChange={e => put({ isNew: e.target.checked })} />New this week</label></div>
      </div>
      <label htmlFor="fout" className="check"><input id="fout" type="checkbox" checked={f.out === today()} onChange={e => put({ out: e.target.checked ? today() : undefined })} />Sold out today (clears itself tomorrow)</label>

      <fieldset><legend>Colour</legend><div className="swatches">{PALETTE.map(c => <button key={c} style={{ background: c }} aria-label={'Colour ' + c} aria-pressed={f.base === c} onClick={() => put({ base: c, deep: deepOf(c), fleck: null, flk: 0 })} />)}<label className="any" htmlFor="fcol">Any colour<input id="fcol" type="color" value={f.base} onChange={e => put({ base: e.target.value, deep: deepOf(e.target.value), fleck: null, flk: 0 })} /></label></div></fieldset>
      <fieldset><legend>Shape</legend><div className="shapes">{SHAPES.map((s, k) => <button key={s} aria-pressed={f.shape === k} onClick={() => put({ shape: k })}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={icons[s]} /></svg>{s}</button>)}</div></fieldset>
      <div className="two">
        <div><label htmlFor="fsauce">Sauce on top</label><select id="fsauce" value={sauceName} onChange={e => put({ drizzle: SAUCES[e.target.value], drz: 1 })}>{Object.keys(SAUCES).map(s => <option key={s}>{s}</option>)}</select></div>
        <div><label htmlFor="frip">Sauce folded in</label><select id="frip" value={ripName} onChange={e => put({ ripple: SAUCES[e.target.value], rip: .7 })}>{ripName === 'Keep as it is' && <option>Keep as it is</option>}{Object.keys(SAUCES).map(s => <option key={s}>{s}</option>)}</select></div>
        <div><label htmlFor="ftop">Topping</label><select id="ftop" value={topName} onChange={e => { const t = TOPPINGS[e.target.value]; put({ top: t, n: COUNT[t] || 0, top2: null, n2: 0 }) }}>{Object.keys(TOPPINGS).map(s => <option key={s}>{s}</option>)}</select></div>
      </div>
      {online && <div><label htmlFor="fkey">Shop password</label><input id="fkey" type="password" autoComplete="current-password" value={key} onChange={e => { setKey(e.target.value); setMsg('') }} /></div>}
      <div className="row obar"><button className="btn ink" disabled={busy} onClick={publish}>{busy ? 'Saving…' : 'Put it on the counter'}</button>
        {sure ? <><button className="btn line" onClick={() => { drop(); setSure(false); if (online) { setList(items); setMsg('Your changes are cleared.') } else { reset(); setList(MENU); setMsg('Back to the 25 December menu.') } }}>Yes, clear my changes</button><button className="btn line" onClick={() => setSure(false)}>Keep them</button></> : <button className="btn line" onClick={() => setSure(true)}>Start again</button>}
        <span aria-live="polite">{msg || (dirty ? 'You have changes that aren’t on the counter yet.' : '')}</span></div>
      <p className="fine">{online ? 'Everyone who opens the website sees the new menu, usually within a minute.' : 'In this demo, changes are saved only in your browser. The project includes a small server that shows them to every customer.'}</p>
    </div>
  </main>
}
