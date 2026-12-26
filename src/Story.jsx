import React, { useEffect, useRef, useState } from 'react'
import { logo } from './gl/brand.js'

const PIC = 'my-friday-cup.png'
// A phone-shaped picture of the cup to post as a story
function draw(shot, names, size) {
  const c = document.createElement('canvas'), W = c.width = 1080, H = c.height = 1920, x = c.getContext('2d')
  let g = x.createLinearGradient(0, 0, W, 0); g.addColorStop(0, '#d9c4ae'); g.addColorStop(.45, '#ead7c4'); g.addColorStop(1, '#cfb7a0'); x.fillStyle = g; x.fillRect(0, 0, W, H)
  g = x.createLinearGradient(0, 860, 0, 1330); g.addColorStop(0, 'rgba(255,140,40,0)'); g.addColorStop(.6, 'rgba(255,140,40,.35)'); g.addColorStop(.95, 'rgba(255,132,24,.9)'); g.addColorStop(1, '#ffd67a'); x.fillStyle = g; x.fillRect(0, 860, W, 470)
  g = x.createLinearGradient(0, 1330, 0, 1470); g.addColorStop(0, '#ffe9c6'); g.addColorStop(1, '#efe0d1'); x.fillStyle = g; x.fillRect(0, 1330, W, H)
  x.drawImage(shot, 0, 478)
  x.fillStyle = '#2a0f06'; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.font = '500 118px Barlow, sans-serif'; x.fillText('My Friday cup', W / 2, 420); logo(x, W / 2, 190, 210)
  x.fillStyle = '#e65d2d'; x.fillRect(0, 1530, W, 390); x.fillStyle = '#fff8f1'
  let s = 92; const fit = () => { x.font = `400 ${s}px "Patrick Hand SC", cursive`; return names.every(n => x.measureText(n.toUpperCase()).width < 960) }; while (!fit() && s > 40) s -= 4
  names.forEach((n, i) => x.fillText(n.toUpperCase(), W / 2, (names.length > 1 ? 1630 : 1680) + i * s * 1.08))
  x.fillStyle = '#2a0f06'; x.font = '600 40px Barlow, sans-serif'; x.fillText('Friday Ice Cream, Saibaba Colony', W / 2, 1838); x.font = '500 36px Barlow, sans-serif'; x.fillText('@fridayicecreamcbe', W / 2, 1886)
  return c
}

export default function Story({ stage, names, size, close }) {
  const box = useRef(), [pic, setPic] = useState(null), [msg, setMsg] = useState(''), framed = window.self !== window.top
  useEffect(() => {
    const d = box.current; d.showModal ? d.showModal() : d.setAttribute('open', ''); let url, dead = false
    const c = draw(stage.cupShot(1080, 1080), names, size); c.toBlob(b => { if (!b) return; const u = URL.createObjectURL(b); if (dead) { URL.revokeObjectURL(u); return } url = u; setPic({ url: u, file: new File([b], PIC, { type: 'image/png' }) }) }, 'image/png')
    return () => { dead = true; if (url) URL.revokeObjectURL(url) }
  }, [])
  const canShare = !framed && pic && navigator.canShare?.({ files: [pic.file] })
  const share = async () => { try { await navigator.share({ files: [pic.file] }) } catch (e) { if (e.name !== 'AbortError') setMsg('Sharing is blocked here. Press and hold the picture to save it.') } }
  return <dialog ref={box} className="story" aria-label="Your story picture" onClose={close} onClick={e => e.target === box.current && box.current.close()}>
    <div>
      {pic ? <img src={pic.url} width="1080" height="1920" alt={`Story picture of a ${size.toLowerCase()} cup with ${names.join(' and ')}`} /> : <p className="wait">Drawing your picture…</p>}
      <div className="row">{canShare && <button className="btn ink" onClick={share}>Share picture</button>}{pic && !framed && <a className={'btn ' + (canShare ? 'line' : 'ink')} href={pic.url} download={PIC}>Save picture</a>}<button className="btn line" onClick={() => box.current.close()}>Close</button></div>
      <p aria-live="polite">{msg || (framed ? 'Press and hold the picture, or right-click it, to save it.' : '')}</p>
    </div>
  </dialog>
}
