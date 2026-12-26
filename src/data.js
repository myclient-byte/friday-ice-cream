// Everything the shop owner can change lives here.
// Facts: Google listing + the 25 December Instagram story.
export const SHOP = {
  name: 'Friday Ice Cream',
  line: 'ice cream, freshly made',
  address: ['10, Bharathi Park 7th Cross Road', 'Saibaba Colony, Coimbatore 641011'],
  phone: '+91 84518 94289',
  tel: 'tel:+918451894289',
  instagram: 'https://www.instagram.com/fridayicecreamcbe/',
  maps: 'https://www.google.com/maps/search/?api=1&query=Friday%20Ice%20Cream%20Coimbatore&query_place_id=ChIJ3fhc1OJZqDsRVCCgOgr77lY',
  rating: '4.9',
  reviews: 94,
  opens: 12 * 60 + 30,
  closes: 23 * 60 + 30,
  closedDay: 1, // Monday
}

export const CATEGORIES = ['Specials', 'Fruits', 'Chocolates']
export const SHAPES = ['Peaks', 'Swirl', 'Folds', 'Ribbon', 'Mound']
export const SAUCES = { None: null, Chocolate: '#24100a', Caramel: '#a4520c', Berry: '#7d0822' }
export const TOPPINGS = {
  None: null, Nuts: 'nuts', Pistachios: 'pista', Cherries: 'cherries', Raspberries: 'raspberries',
  Blueberries: 'blueberries', 'Cake crumbs': 'crumbs', 'Brownie bits': 'brownie',
  'Chocolate curls': 'curls', 'White curls': 'white', 'Orange peel': 'peel',
}

// base/deep: gelato colour in light and shade · ripple: sauce folded in · drizzle: sauce on top
export const MENU = [
  { name: 'Milo Cheesecake with Nutella', cat: 0, shape: 3, base: '#e2c39b', deep: '#ab7d50', ripple: '#3a1a0c', rip: .8, top: 'curls', n: 60 },
  { name: 'Tiramisu', cat: 0, shape: 2, base: '#f0dfbf', deep: '#c9a36f', ripple: '#5a3319', rip: .55, fleck: '#4a2814', flk: .9, top: 'crumbs', n: 34 },
  { name: 'Plum Cake', cat: 0, isNew: true, shape: 4, base: '#cf9f70', deep: '#8c5732', ripple: '#4d1526', rip: .5, top: 'brownie', n: 46 },
  { name: 'Dulce de Leche', cat: 0, shape: 3, base: '#f2dcb0', deep: '#cf9a53', drizzle: '#a4520c', drz: 1, top: 'nuts', n: 26 },
  { name: 'Mixed Nuts, Cherry & Chocolate', cat: 0, isNew: true, shape: 0, base: '#efe0ba', deep: '#c4a670', ripple: '#7d0822', rip: .75, drizzle: '#24100a', drz: 1, top: 'cherries', n: 9, top2: 'nuts', n2: 70 },
  { name: 'Strawberry & White Chocolate', cat: 1, shape: 2, base: '#f6bdb8', deep: '#d9777f', ripple: '#b01c30', rip: .7, top: 'white', n: 60 },
  { name: 'Blueberry', cat: 1, shape: 4, base: '#9a84b8', deep: '#4b3569', ripple: '#2a1240', rip: .8, top: 'blueberries', n: 22 },
  { name: 'Raspberry Sorbet', cat: 1, shape: 2, base: '#e8486a', deep: '#960f31', top: 'raspberries', n: 9 },
  { name: 'Orange Marmalade', cat: 1, shape: 1, base: '#f9bd66', deep: '#e07f1f', ripple: '#d2540a', rip: .7, top: 'peel', n: 26 },
  { name: 'Ferrero Rocher', cat: 2, shape: 0, base: '#b07c50', deep: '#6b4125', drizzle: '#24100a', drz: 1, fleck: '#e0b878', flk: .5, top: 'nuts', n: 120 },
  { name: 'Whiskey Chocolate Brownie', cat: 2, isNew: true, shape: 3, base: '#80502f', deep: '#3b1e0e', ripple: '#a4520c', rip: .45, top: 'brownie', n: 60 },
  { name: 'Truffle Chocolate', cat: 2, shape: 1, base: '#5e311b', deep: '#1f0c05', top: 'nuts', n: 130 },
]

// Named by customers in Google reviews or shown on the shop's Instagram grid.
export const PAST = [
  { name: 'Palkova', bg: '#EBCF9A', ink: '#3b2208', shape: 4, base: '#f8ebcf', deep: '#dcbf88', fleck: '#c98f45', flk: .8, top: 'crumbs', n: 30 },
  { name: 'Pista', bg: '#A9BA66', ink: '#20290a', shape: 0, base: '#cbd691', deep: '#83954a', top: 'pista', n: 80 },
  { name: 'Mango & Lemon', bg: '#F6B21E', ink: '#3f2500', shape: 2, base: '#fccb48', deep: '#ec9414', ripple: '#fdf0a4', rip: .7 },
  { name: 'Custard Apple', bg: '#C9CFA4', ink: '#262a10', shape: 3, base: '#f8f5e8', deep: '#d8d2b6' },
  { name: 'Belgian Chocolate', bg: '#4A2414', ink: '#fbe9d8', shape: 1, base: '#74422a', deep: '#2a1109', drizzle: '#180803', drz: 1, top: 'curls', n: 50 },
]

export const PALETTE = ['#f8ebcf', '#efe0ba', '#e2c39b', '#b07c50', '#5e311b', '#f6bdb8', '#e8486a', '#9a84b8', '#f9bd66', '#fccb48', '#cbd691', '#b8d8d0']

// A shade for the folds, worked out from the colour the owner picks.
export function deepOf(hex) {
  const n = parseInt(hex.slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255].map(v => v / 255)
  const m = Math.max(...c)
  return '#' + c.map(v => Math.round(255 * Math.min(1, Math.max(0, (m - (m - v) * 1.45) * .66))).toString(16).padStart(2, '0')).join('')
}
