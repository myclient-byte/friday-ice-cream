import { SHOP } from './data.js'
const DAY = 864e5, IST = 330 * 6e4
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
export const clock = m => { const h = Math.floor(m / 60), n = m % 60; return `${h % 12 || 12}${n ? ':' + String(n).padStart(2, '0') : ''}\u00a0${h < 12 ? 'am' : 'pm'}` }
// Coimbatore time, wherever the visitor is
export function shopTime(now = Date.now()) {
  const d = new Date(now + IST), day = d.getUTCDay(), min = d.getUTCHours() * 60 + d.getUTCMinutes(), shut = day === SHOP.closedDay
  const open = !shut && min >= SHOP.opens && min < SHOP.closes
  let text
  if (open) text = `Open until ${clock(SHOP.closes)}`
  else if (!shut && min < SHOP.opens) text = `Closed now, opens today at ${clock(SHOP.opens)}`
  else { let n = 1; while ((day + n) % 7 === SHOP.closedDay) n++; text = `Closed now, opens ${n === 1 ? 'tomorrow' : DAYS[(day + n) % 7]} at ${clock(SHOP.opens)}` }
  let k = (5 - day + 7) % 7; if (k === 0 && min >= SHOP.opens) k = 7
  const f = new Date(now + IST + k * DAY), when = k === 0 ? 'today' : k === 1 ? 'tomorrow' : `in ${k} days`
  return { open, text, day, short: open ? 'Open now' : 'Closed now', nextFriday: `${f.getUTCDate()} ${MON[f.getUTCMonth()]}`, when, night: min > 19 * 60 || min < 6 * 60 ? .95 : min > 17.5 * 60 ? .6 : .4 }
}
export const today = (now = Date.now()) => new Date(now + IST).toISOString().slice(0, 10) // the date in Coimbatore
export const lastFriday = (now = Date.now()) => { const d = new Date(now + IST); return new Date(now + IST - (d.getUTCDay() + 2) % 7 * DAY).toISOString().slice(0, 10) }
export const longDate = iso => { const d = new Date(iso + 'T00:00:00Z'); return `${DAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MON[d.getUTCMonth()]}` }
// a menu is current for a week; after that the page says so instead of calling it new
export const isOld = (iso, now = Date.now()) => (Date.parse(today(now)) - Date.parse(iso)) / DAY > 7
