import React from 'react'
import { MENU, PAST } from './data.js'
const same = (a, b) => b && a.name === b.name && a.base === b.base && a.shape === b.shape && a.top === b.top
// Still pictures for devices without 3D. New flavours the owner adds are drawn in their own colour.
export function LitePan({ f, eager = false }) {
  const i = MENU.findIndex(m => same(f, m)), p = PAST.findIndex(m => same(f, m)), id = i >= 0 ? 'menu-' + i : p >= 0 ? 'past-' + p : null
  if (id) return <img className="still" src={`./still/${id}.webp`} width="900" height="780" alt="" decoding="async" loading={eager ? 'eager' : 'lazy'} />
  return <svg className="still" viewBox="0 0 300 220" aria-hidden="true"><path d="M20 96h260l-22 96q-3 12-16 12H58q-13 0-16-12z" fill="#b9b4ae" /><path d="M36 100c6-34 34-26 48-50 14-22 40-30 62-12 24-18 48-4 58 20 28-2 52 14 60 42z" fill={f.base} /><path d="M70 100c10-22 34-22 46-40 16 16 44 10 58 22 14-8 30-2 40 18z" fill={f.deep} opacity=".35" /><path d="M12 92h276v10H12z" fill="#dedad5" /></svg>
}
export function LiteCup({ a, b, size }) {
  const k = [.84, .93, 1][size]
  return <svg className="still" viewBox="0 0 300 330" aria-hidden="true"><g transform={`translate(150 320) scale(${k}) translate(-150 -320)`}><path d="M178 60 214 6q10-8 16 4l-34 80z" fill="#dfb888" /><path d="M66 156c-4-54 30-92 84-94v94z" fill={a.base} /><path d="M234 156c4-54-30-92-84-94v94z" fill={b.base} /><path d="M84 156c0-34 20-56 48-66-10 22-12 44-8 66zM216 156c0-30-14-52-36-62 6 22 8 42 4 62z" fill="#000" opacity=".1" /><path d="M52 152h196l-26 160q-2 8-10 8H88q-8 0-10-8z" fill="#fbf7f1" /><path d="M107 186h86l-3 88h-80z" fill="#f4280e" /><rect x="46" y="146" width="208" height="12" rx="6" fill="#fffdf9" /><g fontFamily="Nunito Sans, sans-serif" fontWeight="800" fill="#fff"><text x="121" y="219" fontSize="28">FRI</text><text x="121" y="243" fontSize="28">DAY</text><text x="122" y="261" fontSize="12.5">ice cream</text></g></g></svg>
}
