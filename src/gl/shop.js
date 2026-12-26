// The shop, built from photos of the real one: compound wall and red gate, tiled benches, orange room, blue kitchen.
// Light is painted into the textures, so it stays quick on phones.
import * as THREE from 'three'
import { Reflector } from 'three/examples/jsm/objects/Reflector.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { rng, steel, hardware, gelatoGeometry, gelatoMaterial, toppings, label, whitePlastic } from './index.js'
import { bake } from './bake.js'
import { logo } from './brand.js'
import { Man } from './man.js'

const V = THREE.Vector3, PI = Math.PI
function tex(w, h, draw, rep) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t
}
const lin = (x, x0, y0, x1, y1, stops) => { const g = x.createLinearGradient(x0, y0, x1, y1); stops.forEach(s => g.addColorStop(s[0], s[1])); return g }
const rad = (x, cx, cy, r, stops, sx = 1, sy = 1) => { x.save(); x.translate(cx, cy); x.scale(sx, sy); const g = x.createRadialGradient(0, 0, 0, 0, 0, r); stops.forEach(s => g.addColorStop(s[0], s[1])); x.fillStyle = g; x.fillRect(-r, -r, 2 * r, 2 * r); x.restore() }
const grain = (x, w, h, a, n = 9000, r = rng(.3)) => { for (let i = 0; i < n; i++) { x.fillStyle = r() > .5 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a})`; x.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3) } }
// a wall lamp's cone of light, up and down
const lamp = (x, cx, cy, u, a = 1) => [1, -1].forEach(d => { x.save(); x.globalCompositeOperation = 'lighter'; x.translate(cx, cy); x.scale(1, -d); const g = x.createLinearGradient(0, 0, 0, 1.25 * u); g.addColorStop(0, 'rgba(255,214,150,.9)'); g.addColorStop(.3, 'rgba(225,150,85,.4)'); g.addColorStop(1, 'rgba(120,60,20,0)'); for (let i = 0; i < 9; i++) { x.globalAlpha = .15 * a; x.fillStyle = g; x.beginPath(); const s = .1 + i * .035; x.moveTo(-.04 * u, .05 * u); x.lineTo(.04 * u, .05 * u); x.lineTo(s * 1.35 * u, 1.25 * u); x.lineTo(-s * 1.35 * u, 1.25 * u); x.fill() } x.restore() })
// white tile with small grey pieces, as on the benches
const mosaic = (x, w, h, n, warm) => { x.fillStyle = warm; x.fillRect(0, 0, w, h); const r = rng(.77), c = w / n; for (let j = 0; j * c * .62 < h; j++) for (let i = 0; i < n; i++) if ((i + j) % 2 === 0) { x.fillStyle = `rgba(60,48,42,${.18 + r() * .34})`; x.fillRect(i * c + c * .16, j * c * .62 + c * .1, c * .68, c * .4) } x.strokeStyle = 'rgba(70,50,40,.35)'; x.lineWidth = 2; for (let i = 0; i <= 4; i++) { x.beginPath(); x.moveTo(i * w / 4, 0); x.lineTo(i * w / 4, h); x.stroke() } }

export class Shop {
  constructor(renderer, env, quality) {
    this.r = renderer; this.q = quality; const S = this.scene = new THREE.Scene(); S.environment = env; S.environmentIntensity = 1
    this.inside = []; this.lights = 1; this.power = 0; this.t = 0; this.k = quality > 1 ? 1 : .625
    const key = new THREE.DirectionalLight('#ffe9d2', 2.3); key.position.set(-2, 5, 3); S.add(key)
    // built one part at a time, so the page stays responsive while it loads
    this.steps = [() => this.sky(), () => this.facade(), () => this.sign(), () => this.glass(), () => this.room(), () => this.furniture(), () => this.counter(), () => this.people(), () => this.court(), () => this.compound(), () => this.street(), () => this.garden()]
  }
  basic(o, inside) { const m = new THREE.MeshBasicMaterial({ toneMapped: false, ...o }); if (inside) { m.userData.c = m.color.clone(); this.inside.push(m) } return m }
  plane(w, h, m, x, y, z, rx = 0, ry = 0) { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); p.position.set(x, y, z); p.rotation.set(rx, ry, 0); this.scene.add(p); return p }
  glow(w, h, fn, x, y, z, rx = 0, ry = 0) { return this.plane(w, h, this.basic({ map: tex(256, 128, (c, a, b) => { c.fillStyle = '#000'; c.fillRect(0, 0, a, b); fn(c, a, b) }), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), x, y, z, rx, ry) }
  // many plain boxes drawn as one object; each side gets its own brightness. [w, h, d, x, y, z, colour, turn]
  boxes(list, inside, to = this.scene) {
    const shade = [.72, .72, 1.16, .5, 1, .6], c = new THREE.Color(), m4 = new THREE.Matrix4()
    const gs = list.map(([w, h, d, x, y, z, col, ry = 0]) => { const g = new THREE.BoxGeometry(w, h, d), a = []; for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { c.set(col).multiplyScalar(shade[f]); a.push(c.r, c.g, c.b) } g.setAttribute('color', new THREE.Float32BufferAttribute(a, 3)); g.applyMatrix4(m4.makeRotationY(ry).setPosition(x, y, z)); return g })
    const m = new THREE.Mesh(mergeGeometries(gs), this.basic({ vertexColors: true }, inside)); to.add(m); return m
  }

  sky() {
    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, toneMapped: false, uniforms: { uN: { value: .7 } },
      vertexShader: 'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 v;uniform float uN;
        float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
        vec3 s(vec3 c){return pow(c,vec3(2.2));}
        void main(){float y=max(0.,v.y);
          vec3 a=mix(s(vec3(.62,.40,.40)),s(vec3(.115,.125,.205)),uN),b=mix(s(vec3(.33,.27,.44)),s(vec3(.07,.085,.165)),uN),c=mix(s(vec3(.12,.14,.30)),s(vec3(.04,.05,.115)),uN);
          vec3 k=mix(a,b,smoothstep(0.02,.22,y));k=mix(k,c,smoothstep(.18,.7,y));
          vec2 g=vec2(atan(v.x,v.z)*110.,v.y*150.);k+=step(.9972,h(floor(g)))*smoothstep(.32,.05,length(fract(g)-.5))*smoothstep(.22,.5,y)*(.12+.34*uN);
          gl_FragColor=vec4(k,1.);
          #include <colorspace_fragment>
        }`,
    })
    this.scene.add(new THREE.Mesh(new THREE.SphereGeometry(120, 32, 20), this.skyMat))
    // the houses around it
    const win = tex(256, 256, (x, w, h) => { x.fillStyle = '#17141f'; x.fillRect(0, 0, w, h); const r = rng(.9); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const on = r() > .72; x.fillStyle = on ? ['#d99a4c', '#c98242', '#8fa3c4'][Math.floor(r() * 3)] : '#211d2b'; x.fillRect(26 + i * 56, 30 + j * 54, 30, 30) } })
    const dark = this.basic({ color: '#15121b' }), w = this.basic({ map: win });[[-11.5, 6.6, 6.5, -6], [-18, 8.5, 6, -11], [10.8, 5.6, 6.5, -5], [17, 8, 7, -10], [2, 6.4, 7, -13]].forEach(([x, h, W, z]) => { const b = new THREE.Mesh(new THREE.BoxGeometry(W, h, 5), [w, w, dark, dark, w, dark]); b.position.set(x, h / 2, z); this.scene.add(b) })
  }

  facade() {
    const X0 = -2.42, X1 = 4.1, Y1 = 4.52, w = X1 - X0, fw = Math.round(2048 * this.k)
    const wall = tex(fw, Math.round(fw * Y1 / w), (x, W, H) => {
      const u = W / w, px = v => (v - X0) * u, py = v => H - v * u
      x.fillStyle = lin(x, 0, 0, W, 0, [[0, '#54463f'], [.45, '#4a3b32'], [.72, '#574631'], [1, '#3c2e20']]); x.fillRect(0, 0, W, H); x.fillStyle = lin(x, 0, 0, 0, H, [[0, 'rgba(12,10,20,.5)'], [.4, 'rgba(12,10,20,.08)'], [1, 'rgba(0,0,0,.12)']]); x.fillRect(0, 0, W, H); grain(x, W, H, .02, 14000 * this.k)
      const r = rng(.7); for (let i = 0; i < 34; i++) rad(x, r() * W, r() * H, (60 + r() * 160) * this.k, [[0, `rgba(${r() > .5 ? '255,225,190' : '10,8,14'},.05)`], [1, 'rgba(0,0,0,0)']])
      x.globalCompositeOperation = 'lighter'
      rad(x, px(.07), py(3.81), 1.75 * u, [[0, 'rgba(255,46,14,.75)'], [.42, 'rgba(235,40,12,.5)'], [.62, 'rgba(150,24,8,.2)'], [1, 'rgba(0,0,0,0)']]) // red spill of the sign
      rad(x, px(2.02), py(1.6), 1.1 * u, [[0, 'rgba(255,130,50,.34)'], [1, 'rgba(0,0,0,0)']], .55, 1.5); rad(x, px(-2.02), py(1.6), .8 * u, [[0, 'rgba(255,130,50,.34)'], [1, 'rgba(0,0,0,0)']], .55, 1.7)
      rad(x, px(3.1), py(.42), 1.3 * u, [[0, 'rgba(255,196,70,.5)'], [1, 'rgba(0,0,0,0)']], 1, .42); lamp(x, px(2.93), py(1.86), u, 1.7); rad(x, px(2.93), py(1.86), 1.5 * u, [[0, 'rgba(200,130,70,.34)'], [1, 'rgba(0,0,0,0)']])
      // shadow of the little tree
      x.globalCompositeOperation = 'source-over'; x.strokeStyle = 'rgba(20,12,8,.34)'; x.lineCap = 'round'; x.lineWidth = .05 * u; x.beginPath(); x.moveTo(px(3.45), py(.9)); x.quadraticCurveTo(px(3.3), py(1.8), px(2.62), py(2.7)); x.stroke()
      x.fillStyle = 'rgba(255,190,130,.16)'; x.fillRect(0, py(3.13), W, .02 * u); x.fillStyle = 'rgba(200,190,200,.2)'; x.fillRect(0, 0, W, .025 * u)
    })
    const s = new THREE.Shape(); s.moveTo(X0, 0); s.lineTo(X1, 0); s.lineTo(X1, Y1); s.lineTo(X0, Y1); const o = new THREE.Path(); o.moveTo(-2, .2); o.lineTo(-2, 3.1); o.lineTo(2, 3.1); o.lineTo(2, .2); s.holes.push(o)
    const g = new THREE.ShapeGeometry(s), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) - X0) / w, p.getY(i) / Y1)
    this.scene.add(new THREE.Mesh(g, this.basic({ map: wall })))
    this.boxes([[.12, Y1, 6.4, X0 + .06, Y1 / 2, -3.21, '#2f2826'], [.12, Y1, 6.4, X1 - .06, Y1 / 2, -3.21, '#2a221d'], [w, .06, 6.5, (X0 + X1) / 2, Y1 + .03, -3.24, '#2b2527']])
    this.boxes([[.03, 2.9, .2, -2, 1.65, -.108, '#e89a5c'], [.03, 2.9, .2, 2, 1.65, -.108, '#d98a4c'], [3.965, .03, .2, 0, 3.1, -.108, '#c9743a']], true)
    this.boxes([[.1, .2, .1, 2.93, 1.86, .05, '#2a2422'], [.1, .2, .1, -3.5, 1.86, 1.95, '#2a2422'], [.1, .2, .1, 4.05, 1.86, 1.6, '#2a2422']]); this.boxes([[.08, .015, .08, 2.93, 1.967, .06, '#fff1cf'], [.08, .015, .08, 2.93, 1.753, .06, '#fff1cf'], [.05, .13, .012, 2.93, 1.86, .105, '#ffe6b0']])
  }

  sign() {
    const s = 1.42, y = 3.81, X = .07, side = (c) => this.basic({ color: c }), A = { blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }
    const face = (bg, ink) => tex(Math.round(1024 * this.k), Math.round(1024 * this.k), (x, w) => logo(x, w / 2, w / 2, w, { bg, ink }))
    const off = new THREE.Mesh(new THREE.BoxGeometry(s, s, .16), [side('#4e1009'), side('#4e1009'), side('#3a0c07'), side('#5c140b'), this.basic({ map: face('#7c1a0f', '#b9a9a4') }), side('#200')]); off.position.set(X, y, .09); this.scene.add(off)
    const on = new THREE.Mesh(new THREE.BoxGeometry(s + .008, s + .008, .172), [side('#c81f08'), side('#c81f08'), side('#a81a06'), side('#ff5a2c'), this.basic({ map: face('#fb2a10', '#ffffff') }), side('#200')]); on.position.copy(off.position); this.scene.add(on); on.material.forEach(m => { m.transparent = true })
    const halo = this.glow(3.9, 3.9, (x, w, h) => { x.scale(1, h / w); rad(x, w / 2, w / 2, w / 2, [[0, 'rgba(255,60,20,.5)'], [.36, 'rgba(255,48,16,.42)'], [.6, 'rgba(160,22,8,.16)'], [1, 'rgba(0,0,0,0)']]) }, X, y, .22)
    this.on = [on.material, [halo.material], off]
  }

  // one glass door in the middle, black fittings, and the hours printed on the glass
  glass() {
    const pic = tex(256, 512, (x, w, h) => { x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.globalAlpha = .42; x.fillStyle = lin(x, 0, 0, w, h, [[0, '#0d1220'], [.3, '#000'], [.46, '#222636'], [.53, '#080a12'], [.7, '#141824'], [1, '#000']]); x.fillRect(0, 0, w, h) })
    const gm = this.basic({ map: pic, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), z = -.05
    this.plane(1.5, 2.9, gm, -1.25, 1.65, z); this.plane(1.45, 2.9, gm, 1.275, 1.65, z); this.plane(1.05, .56, gm, .025, 2.82, z)
    const K = '#17130f', e = '#7d5a42'
    this.boxes([[.012, 2.9, .012, -.5, 1.65, z, e], [.012, 2.9, .012, .55, 1.65, z, e], [1.05, .012, .012, .025, 2.54, z, e], [.13, .09, .06, -1.8, 3.05, z, K], [.15, .09, .06, -.5, 3.05, z, K], [.15, .09, .06, .55, 3.05, z, K], [.13, .09, .06, 1.8, 3.05, z, K], [.15, .13, .05, -.47, 2.52, z, K], [.3, .15, .05, .5, 2.53, z, K], [.17, .07, .05, -.56, .24, z, '#8d8580'], [.17, .07, .05, .62, .24, z, '#8d8580']])
    const d = this.door = new THREE.Group(); d.position.set(.55, 0, z); this.scene.add(d); const leaf = new THREE.Mesh(new THREE.PlaneGeometry(1.03, 2.3), gm); leaf.position.set(-.52, 1.37, 0); d.add(leaf)
    this.boxes([[.012, 2.3, .012, -1.035, 1.37, 0, '#a98a70'], [.034, .95, .03, -.93, 1.32, .055, '#191512'], [.034, .95, .03, -.93, 1.32, -.055, '#191512'], [.03, .03, .1, -.93, 1.7, 0, '#191512'], [.03, .03, .1, -.93, .94, 0, '#191512'], [.18, .08, .05, -.1, .26, 0, '#8d8580'], [.15, .07, .05, -.94, .25, 0, '#8d8580']], false, d)
    const hrs = tex(512, 384, (x, w, h) => { x.fillStyle = 'rgba(38,26,22,.86)'; x.textBaseline = 'top'; x.font = '600 62px "Nunito Sans", Barlow, sans-serif';['open', 'tue–sun', '12:30–23:30'].forEach((t, i) => x.fillText(t, 16, 16 + i * 74)); x.font = '500 30px Barlow, sans-serif'; x.fillText('(we’re closed on Mondays)', 18, 262) })
    this.plane(.56, .42, this.basic({ map: hrs, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), -1.02, 1.86, z + .008)
  }

  room() {
    const L = 5.5, H = 2.9, b = (m) => this.basic({ map: m }, true), q = this.k
    const cove = (x, w, h, y) => { // the line of light on the ledge
      x.fillStyle = lin(x, 0, y - h * .34, 0, y, [[0, 'rgba(255,150,40,0)'], [.5, 'rgba(255,146,38,.26)'], [.84, 'rgba(255,150,34,.8)'], [1, 'rgba(255,214,110,1)']]); x.fillRect(0, y - h * .34, w, h * .34); x.fillStyle = '#ffe9a6'; x.fillRect(0, y - 3, w, 5)
      x.fillStyle = lin(x, 0, y, 0, h, [[0, '#e58f4e'], [.12, '#c56e36'], [1, '#87471f']]); x.fillRect(0, y + 2, w, h); x.fillStyle = 'rgba(80,35,15,.35)'; x.fillRect(0, y + h * .075, w, 2)
    }
    const side = (door) => tex(Math.round(1024 * q), Math.round(540 * q), (x, w, h) => {
      const flip = door; x.save(); if (flip) { x.translate(w, 0); x.scale(-1, 1) } // left end = the street
      x.fillStyle = lin(x, 0, 0, 0, h, [[0, '#d2591a'], [.45, '#dd6a24'], [1, '#bd5720']]); x.fillRect(0, 0, w, h); x.fillStyle = lin(x, 0, 0, w, 0, [[0, 'rgba(110,40,8,.3)'], [.5, 'rgba(0,0,0,0)'], [1, 'rgba(255,190,130,.28)']]); x.fillRect(0, 0, w, h)
      for (let i = 0; i < 4; i++) rad(x, w * (.14 + i * .24), -8, 150 * q, [[0, 'rgba(255,170,90,.5)'], [1, 'rgba(255,150,70,0)']], .5, 1.3)
      cove(x, w, h, h * .655); if (door) { x.fillStyle = '#b05a26'; x.fillRect(w * .1, h * .22, w * .17, h * .8); x.fillStyle = '#dc8145'; x.fillRect(w * .112, h * .24, w * .146, h * .8); x.fillStyle = '#5d3a24'; x.fillRect(w * .235, h * .64, 9 * q, 9 * q) } x.restore()
    })
    this.plane(L, H, b(side(false)), -2.1, .2 + H / 2, -L / 2 - .15, 0, PI / 2); this.plane(L, H, b(side(true)), 2.1, .2 + H / 2, -L / 2 - .15, 0, -PI / 2)
    this.plane(4.2, L, b(tex(Math.round(768 * q), Math.round(1024 * q), (x, w, h) => { x.fillStyle = lin(x, 0, 0, 0, h, [[0, '#e58a40'], [.35, '#da6520'], [1, '#cb5512']]); x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(120,52,16,.35)'; x.lineWidth = 4 * q; x.beginPath(); x.moveTo(w * .84, h * .95); x.lineTo(w * .6, h * .5); x.moveTo(w * .2, h * .3); x.lineTo(w * .8, h * .3); x.moveTo(w * .2, h * .3); x.lineTo(w * .2, h * .22); x.stroke(); for (let i = 0; i < 12; i++) { const a = w * (.16 + (i % 3) * .34), c = h * (.12 + Math.floor(i / 3) * .25); rad(x, a, c, 34 * q, [[0, i === 4 ? '#fff' : 'rgba(255,226,180,.95)'], [.2, 'rgba(255,200,130,.8)'], [1, 'rgba(255,170,90,0)']]) } })), 0, 3.1, -L / 2 - .15, PI / 2)
    // reflective tiles: the blue kitchen shows in the floor
    this.plane(4.2, L, b(tex(Math.round(768 * q), Math.round(1024 * q), (x, w, h) => { x.fillStyle = lin(x, 0, 0, 0, h, [[0, '#8d5533'], [.5, '#a5683f'], [1, '#c79a77']]); x.fillRect(0, 0, w, h); rad(x, w * .52, h * .42, 260 * q, [[0, 'rgba(190,205,240,.5)'], [1, 'rgba(190,205,240,0)']], .62, 1.5); x.fillStyle = lin(x, 0, 0, w, 0, [[0, 'rgba(255,170,60,.42)'], [.2, 'rgba(255,160,60,0)'], [.8, 'rgba(255,160,60,0)'], [1, 'rgba(255,170,60,.42)']]); x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(70,35,18,.32)'; x.lineWidth = 3 * q; for (let i = 0; i <= 5; i++) { x.beginPath(); x.moveTo(i * w / 5, 0); x.lineTo(i * w / 5, h); x.stroke() } for (let i = 0; i <= 7; i++) { x.beginPath(); x.moveTo(0, i * h / 7); x.lineTo(w, i * h / 7); x.stroke() } })), 0, .2, -L / 2 - .15, -PI / 2)
    // back wall with two openings into the blue kitchen
    const zB = -L - .15, s = new THREE.Shape(); s.moveTo(-2.1, .2); s.lineTo(2.1, .2); s.lineTo(2.1, 3.1); s.lineTo(-2.1, 3.1);[[-1.78, -.98], [-.62, 1.22]].forEach(([a, c]) => { const o = new THREE.Path(); o.moveTo(a, .2); o.lineTo(a, 2.42); o.lineTo(c, 2.42); o.lineTo(c, .2); s.holes.push(o) })
    const bg = new THREE.ShapeGeometry(s), p = bg.attributes.position, uv = bg.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + 2.1) / 4.2, (p.getY(i) - .2) / 2.9)
    const back = new THREE.Mesh(bg, b(tex(512, 356, (x, w, h) => { x.fillStyle = lin(x, 0, 0, 0, h, [[0, '#d9702c'], [.3, '#e88d4b'], [1, '#bb6630']]); x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(140,60,20,.25)'; x.fillRect(0, h * .1, w, 5); x.fillStyle = 'rgba(255,225,180,.4)'; x.fillRect(w * .16, h * .115, w * .68, 5) }))); back.position.z = zB; this.scene.add(back)
    const tiles = tex(Math.round(1024 * q), Math.round(512 * q), (x, w, h) => {
      x.fillStyle = lin(x, 0, 0, 0, h, [[0, '#c3d4f6'], [.4, '#a8bfee'], [1, '#6f88c0']]); x.fillRect(0, 0, w, h); const n = 74; for (let i = 0; i < n; i++) { const a = i * w / n; x.fillStyle = 'rgba(255,255,255,.2)'; x.fillRect(a, 0, w / n * .3, h); x.fillStyle = 'rgba(50,70,130,.24)'; x.fillRect(a + w / n * .78, 0, w / n * .22, h) }
      x.strokeStyle = 'rgba(70,90,150,.28)'; x.lineWidth = 2; for (let i = 1; i < 5; i++) { x.beginPath(); x.moveTo(0, i * h / 5); x.lineTo(w, i * h / 5); x.stroke() } x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 1.5; const r = rng(.21); for (let i = 0; i < 9; i++) { x.beginPath(); let a = r() * w, c = r() * h; x.moveTo(a, c); for (let k = 0; k < 6; k++) { a += (r() - .3) * 60; c += (r() - .5) * 60; x.lineTo(a, c) } x.stroke() }
      rad(x, w * .5, 0, w * .4, [[0, 'rgba(255,255,255,.7)'], [1, 'rgba(255,255,255,0)']], 1, .7)
    })
    this.plane(4.6, 2.9, b(tiles), 0, 1.65, zB - 1.5); this.plane(4.6, 1.5, this.basic({ color: '#7c8db4' }, true), 0, .19, zB - .75, -PI / 2); this.plane(4.6, 1.5, this.basic({ color: '#dfe8fb' }, true), 0, 3.09, zB - .75, PI / 2)
    // kitchen: worktop, machines, grey fridge
    this.boxes([[2.1, .06, .5, .2, 1.1, zB - 1.2, '#d5dbe8'], [2.1, .86, .46, .2, .63, zB - 1.22, '#8f9cba'], [.34, .5, .34, -.32, 1.38, zB - 1.2, '#b9c1d2'], [.24, .16, .3, -.32, 1.66, zB - 1.2, '#6d7487'], [.2, .34, .2, .16, 1.3, zB - 1.15, '#a9b1c4'], [.16, .42, .2, .74, 1.34, zB - 1.2, '#c9d0de'], [.4, .03, .24, .3, 1.86, zB - 1.35, '#8791ab'], [.09, .16, .09, .18, 1.95, zB - 1.35, '#e6602a'], [.09, .13, .09, .32, 1.94, zB - 1.35, '#f1ede6'], [.09, .16, .09, .46, 1.95, zB - 1.35, '#4c5570'], [.66, 1.95, .6, -1.35, 1.18, zB - 1.2, '#7e879c'], [.3, .22, .02, -1.32, 1.72, zB - .89, '#e9edf6']], true)
  }

  furniture() {
    const z = this.cz = -3.72, wood = '#d39a66', wd = '#b87a4a', ch = '#7a4e35', leg = '#5b3826', B = [], C = []
    // low walls beside the counter, with yellow light at the floor
    const low = tex(256, 128, (x, w, h) => { x.fillStyle = lin(x, 0, 0, 0, h, [[0, '#dd8f55'], [.7, '#b96b36'], [1, '#e39a36']]); x.fillRect(0, 0, w, h) }), lm = this.basic({ map: low }, true)
    // they stop where the counter's posts begin: two surfaces in one place would flicker
    this.plane(1, .9, lm, -1.597, .65, z + .3); this.plane(1, .9, lm, 1.597, .65, z + .3); B.push([1, .03, .5, -1.597, 1.11, z + .06, '#dd9358'], [1, .03, .5, 1.597, 1.11, z + .06, '#dd9358'])
    ;[-1.597, 1.597].forEach(x => { this.boxes([[.98, .022, .02, x, .235, z + .33, '#ffe86a']]); this.glow(1.3, .8, (c, w, h) => { rad(c, w / 2, 0, w / 2, [[0, 'rgba(255,196,60,.62)'], [.4, 'rgba(255,160,40,.26)'], [1, 'rgba(0,0,0,0)']], 1, .95) }, x, .212, z + .72, -PI / 2) })
    ;[[-1.62, -1.15], [-1.62, -2.35], [1.62, -1.15], [1.62, -2.35]].forEach(([x, tz]) => {
      const s = Math.sign(x); B.push([.78, .045, .62, x, .95, tz, wood], [.06, .7, .06, x, .58, tz, leg], [.42, .025, .4, x, .215, tz, leg])
      ;[-.52, .52].forEach(o => { const cx = x - s * .1, cz = tz + o, d = Math.sign(o); C.push([cx, cz, d]) })
    })
    // steel fridge and air conditioner
    B.push([.64, 2.02, .6, 1.66, 1.21, z - .95, '#d59352'], [.62, .012, .61, 1.66, 1.62, z - .949, '#7a4c24'], [.02, .5, .03, 1.42, 1.3, z - .63, '#f0c08a'], [.02, .28, .03, 1.42, 1.86, z - .63, '#f0c08a'], [.16, .3, .02, 1.66, 2.02, z - .64, '#1b1512'], [.09, .02, .02, 1.66, 2.06, z - .628, '#dfe8ff'])
    B.push([.24, .28, .86, 1.98, 2.52, -3.1, '#e2a06a'], [.03, .05, .78, 1.85, 2.41, -3.1, '#4a2a18'], [.52, .74, .42, 1.56, .58, z + 1.0, '#e8c3a0'], [.74, .014, .5, .1, .212, -.55, '#1a1411'])
    this.boxes(B, true)
    // moulded chairs, drawn together
    const sh = new THREE.CylinderGeometry(.215, .19, .3, 22, 1, true, PI * .62, PI * .76 * 1), st = new THREE.CylinderGeometry(.205, .175, .045, 22); sh.translate(0, .62, 0); st.translate(0, .455, 0); const L = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => { const l = new THREE.CylinderGeometry(.014, .011, .47, 6); l.rotateZ(a * .13); l.rotateX(-b * .13); l.translate(a * .17, .225, b * .17); return l })
    const cg = mergeGeometries([sh, st, ...L]), im = new THREE.InstancedMesh(cg, new THREE.MeshStandardMaterial({ color: ch, roughness: .6, side: THREE.DoubleSide, envMapIntensity: .9 }), C.length), o = new THREE.Object3D(); im.material.userData.c = im.material.color.clone(); this.inside.push(im.material)
    C.forEach(([x, cz, d], i) => { o.position.set(x, .2, cz); o.rotation.set(0, d > 0 ? 0 : PI, 0); o.scale.setScalar(1.05); o.updateMatrix(); im.setMatrixAt(i, o.matrix) }); im.frustumCulled = false; this.scene.add(im)
  }

  counter() {
    const z = this.cz, w = 2.08, S = this.scene, K = this.K = .5, top = 1.29
    const front = tex(512, 256, (x, W, H) => { x.fillStyle = lin(x, 0, 0, 0, H, [[0, '#dfa06a'], [1, '#b87643']]); x.fillRect(0, 0, W, H); x.fillStyle = 'rgba(255,240,220,.25)'; x.fillRect(0, 0, W, 5) })
    this.boxes([[w, .56, .56, 0, .5, z, '#d79a68'], [w + .03, .2, .6, 0, .86, z, '#a9784f'], [w + .03, .02, .6, 0, .968, z, '#c9b39c'], [.05, 1.12, .64, -w / 2 - .031, .82, z, '#1b1613'], [.05, 1.12, .64, w / 2 + .031, .82, z, '#1b1613'], [.05, .025, .02, .82, .87, z + .305, '#e8dccb']], true)
    this.plane(w - .02, .54, this.basic({ map: front }, true), 0, .49, z + .283); this.boxes([[w - .06, .012, .5, 0, .982, z, '#6f6a66'], [w + .02, .05, .29, 0, 1.012, z - .447, '#d9b48c'], [w + .01, .8, .04, 0, .6, z - .58, '#a97a50']], true)
    // glass case with its cold white light
    const led = this.basic({ color: '#f4ffff' }); this.rail = new THREE.Group(); S.add(this.rail); const bar = (h, d, y, zz, m = led) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(0, y, zz); this.rail.add(b) }; bar(.013, .02, top, z + .275); bar(.012, .36, top + .012, z + .08, this.basic({ color: '#a9c9c4', transparent: true, opacity: .3, depthWrite: false })); this.rail.children[1].renderOrder = 3; bar(.01, .012, 1.13, z - .26)
    const gm = this.basic({ color: '#1c2a2c', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }); const pane = this.plane(w, .31, gm, 0, 1.135, z + .285); pane.renderOrder = 4; this.rail.add(pane)
    const cool = this.glow(w, .34, (c, a, b) => { c.fillStyle = lin(c, 0, 0, 0, b, [[0, 'rgba(190,240,240,0)'], [.35, 'rgba(190,245,240,.2)'], [1, 'rgba(200,250,245,.42)']]); c.fillRect(0, 0, a, b) }, 0, 1.13, z - .27); cool.renderOrder = 2; this.rail.add(cool)
    this.panRoot = new THREE.Group(); this.panRoot.position.set(0, 1.035, z + .01); this.panRoot.rotation.x = .1; this.panRoot.scale.setScalar(K); S.add(this.panRoot)
    this.pans = []; this.slot = i => ({ x: -1.62 + (i % 6) * .648, z: i < 6 ? .25 : -.25 })
    // twelve pans, spatulas and pins as five draws instead of sixty
    const H = hardware(), k = .158, o = new THREE.Object3D(), base = new THREE.Matrix4(), many = (g, m, fn) => { const im = new THREE.InstancedMesh(g, m, 12); for (let i = 0; i < 12; i++) { const { x, z } = this.slot(i); base.makeScale(k, k, k).setPosition(x, 0, z); o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.set(1, 1, 1); fn(i); o.updateMatrix(); im.setMatrixAt(i, base.clone().multiply(o.matrix)) } im.frustumCulled = false; im.layers.set(1); this.panRoot.add(im) }
    many(H.wallG, steel, () => { o.position.y = -.8; o.scale.y = .8 }); many(H.rimG, steel, () => { })
    const sp = i => { o.position.set(1.2, .62, -.35); o.rotation.set(-.28, -.4, -.34 + (i % 3) * .1); o.scale.setScalar(.92) }; many(H.bladeG, steel, sp); many(H.handleG, whitePlastic, sp)
    many(H.pinG, steel, () => { o.position.set(-1.1, .04, 1.32); o.rotation.set(-.42, .08, .05) })
  }
  // makes the pans that changed; returns how many it made (max: how many to make now)
  setPans(menu, max = 12) {
    const geo = this.geo ||= gelatoGeometry(this.q > 1 ? 110 : 72, this.q > 1 ? 80 : 52); let made = 0
    for (let i = 0; i < 12 && made < max; i++) {
      const f = menu[i], key = JSON.stringify([f.name, f.shape, f.base, f.deep, f.ripple, f.rip, f.drizzle, f.fleck, f.flk, f.top, f.n, f.top2, f.n2]); let p = this.pans[i]; if (p && p.key === key) continue
      made++
      if (p) { p.set.dispose(); p.g.remove(p.tops); p.tops.userData.free() } else {
        p = this.pans[i] = { g: new THREE.Group(), mat: gelatoMaterial(false, this.q < 2) }; const { x, z } = this.slot(i); p.g.position.set(x, 0, z); p.g.scale.setScalar(.158)
        p.mesh = new THREE.Mesh(geo, p.mat); p.mesh.frustumCulled = false; p.mesh.userData.i = i; p.label = label(f.name, false); p.label.position.set(-.55, .34, 1.22); p.label.rotation.set(-.42, .08, .05); p.label.scale.setScalar(1.12); p.g.add(p.mesh, p.label); this.panRoot.add(p.g)
      }
      p.key = key; p.set = bake(this.r, f, { size: this.q > 1 ? 320 : 224 }); const u = p.mat.userData.u; u.hA.value = u.hB.value = p.set.height; u.cA.value = u.cB.value = p.set.color; p.label.userData.set(f.name); p.tops = toppings(p.set, true); p.g.add(p.tops); p.g.traverse(n => n.layers.set(1))
    }
    return made
  }

  people() {
    const m = this.man = new Man(this.q); m.group.position.set(-.16, .2, this.cz - .74); this.scene.add(m.group); this.inside.push(...m.mats); this.greet = 0
  }
  dispose() {
    this.pans?.forEach(p => { p?.set?.dispose?.(); p?.tops?.userData?.free?.(); p?.mat?.dispose?.(); p?.label?.children?.[0]?.material?.map?.dispose?.() })
    this.geo?.dispose()
    this.road?.getRenderTarget?.()?.dispose?.()
    this.scene?.traverse(n => {
      if (n.material) {
        const ms = Array.isArray(n.material) ? n.material : [n.material]
        ms.forEach(m => { m.map?.dispose?.() })
      }
    })
  }

  court() {
    const q = this.k
    this.plane(7.7, 3.7, this.basic({ map: tex(Math.round(1536 * q), Math.round(740 * q), (x, w, h) => {
      const u = w / 7.7, X = v => (v + 3.58) * u, Z = v => v * u; x.fillStyle = '#6b5648'; x.fillRect(0, 0, w, h); const r = rng(.31); for (let i = 0; i < 13; i++) for (let j = 0; j < 7; j++) { x.fillStyle = `rgba(${r() > .5 ? '190,160,135' : '30,20,18'},${r() * .16})`; x.fillRect(i * .62 * u, j * .62 * u, .62 * u, .62 * u) } grain(x, w, h, .035, 9000 * q)
      x.strokeStyle = 'rgba(35,22,16,.55)'; x.lineWidth = 2.5 * q; for (let i = 0; i <= 13; i++) { x.beginPath(); x.moveTo(i * .62 * u, 0); x.lineTo(i * .62 * u, h); x.stroke() } for (let j = 0; j <= 6; j++) { x.beginPath(); x.moveTo(0, j * .62 * u); x.lineTo(w, j * .62 * u); x.stroke() }
      x.globalCompositeOperation = 'lighter'; rad(x, X(0), 0, 2.9 * u, [[0, 'rgba(255,150,75,.85)'], [.5, 'rgba(225,115,55,.4)'], [1, 'rgba(0,0,0,0)']], .85, 1.15); rad(x, X(-2.45), Z(1.9), 1.1 * u, [[0, 'rgba(255,190,60,.75)'], [1, 'rgba(0,0,0,0)']], .55, 1.6); rad(x, X(2.35), Z(1.2), 1.1 * u, [[0, 'rgba(255,190,60,.75)'], [1, 'rgba(0,0,0,0)']], .8, 1.1)
    }) }), .27, .05, 1.85, -PI / 2)
    this.boxes([[4.5, .16, .12, 0, .12, .06, '#7d5a42'], [1.5, .1, .5, .03, .1, .36, '#a5795a']])
    const bench = tex(512, 256, (x, w, h) => { mosaic(x, w, h, 22, '#c2a184'); x.fillStyle = lin(x, 0, 0, w, 0, [[0, 'rgba(60,30,16,.3)'], [1, 'rgba(255,220,180,.14)']]); x.fillRect(0, 0, w, h) }), edge = tex(256, 32, (x, w, h) => { mosaic(x, w, h, 20, '#d9b591') }), tm = this.basic({ map: bench }), em = this.basic({ map: edge }), un = this.basic({ color: '#4b2f1c' })
    // slab, its base, and the strip of light under the front edge
    const slab = (w, d, x, z, y = .5, dir = 'z') => {
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, .1, d), [em, em, tm, un, em, em]); b.position.set(x, y, z); this.scene.add(b); this.boxes([[w - .22, y - .1, d - .22, x, (y - .05) / 2 + .02, z, '#8a5c2e']])
      const fn = (c, a, h) => { c.fillStyle = lin(c, 0, 0, 0, h, [[0, 'rgba(255,214,80,1)'], [.25, 'rgba(255,180,50,.62)'], [1, 'rgba(180,90,10,.1)']]); c.fillRect(0, 0, a, h) }
      if (dir.includes('z')) { this.glow(w - .06, y - .06, fn, x, y / 2, z + d / 2 - .1); this.boxes([[w - .1, .018, .02, x, y - .065, z + d / 2 - .06, '#ffe88a']]) } if (dir.includes('x')) { this.glow(d - .06, y - .06, fn, x + w / 2 - .1, y / 2, z, 0, PI / 2); this.boxes([[.02, .018, d - .1, x + w / 2 - .06, y - .065, z, '#ffe88a']]) } if (dir.includes('l')) { this.glow(d - .06, y - .06, fn, x - w / 2 + .1, y / 2, z, 0, PI / 2); this.boxes([[.02, .018, d - .1, x - w / 2 + .06, y - .065, z, '#ffe88a']]) }
    }
    slab(.76, 2.75, -3.17, 1.95, .52, 'x'); slab(1.98, .72, 3.09, .42, .56, 'z'); slab(.8, 2.4, 3.68, 2.0, .52, 'l'); slab(.86, .7, 2.84, 2.05, .44, 'zl')
    // planters
    const pt = tex(256, 128, (x, w, h) => { x.fillStyle = lin(x, 0, 0, 0, h, [[0, '#a08a75'], [1, '#594a3e']]); x.fillRect(0, 0, w, h); grain(x, w, h, .05, 1500) }), pg = new THREE.BoxGeometry(1.06, .42, .42), pp = pg.attributes.position; for (let i = 0; i < pp.count; i++) if (pp.getY(i) < 0) pp.setXYZ(i, pp.getX(i) * .87, pp.getY(i), pp.getZ(i) * .8)
    const pm = this.basic({ map: pt }), ps = this.basic({ color: '#4c4037' });[-1.32, 1.42].forEach(x => { const b = new THREE.Mesh(pg, [ps, ps, this.basic({ color: '#1c1410' }), ps, pm, ps]); b.position.set(x, .27, .74); this.scene.add(b); this.boxes([[1.12, .055, .035, x, .47, .955, '#a8937e'], [1.12, .055, .035, x, .47, .525, '#7d6c5c'], [.035, .053, .39, x - .5425, .47, .74, '#8d7b6a'], [.035, .053, .39, x + .5425, .47, .74, '#8d7b6a']]) })
  }

  compound() {
    const q = this.k, H = 2.55, S = this.scene
    const inner = (left) => tex(Math.round(768 * q), Math.round(560 * q), (x, w, h) => { const u = w / 3.55, z = v => left ? w - v * u : v * u; x.fillStyle = left ? lin(x, 0, 0, 0, h, [[0, '#6b4740'], [.5, '#8f5f4c'], [1, '#7a4b38']]) : lin(x, 0, 0, 0, h, [[0, '#3f3328'], [.5, '#5a4834'], [1, '#4a3a2a']]); x.fillRect(0, 0, w, h); grain(x, w, h, .025, 6000 * q); lamp(x, z(left ? 1.95 : 1.6), h - 1.86 * u, u, 1.7); x.save(); x.globalCompositeOperation = 'lighter'; rad(x, z(1.9), h - .4 * u, 1.7 * u, [[0, 'rgba(255,180,60,.34)'], [1, 'rgba(0,0,0,0)']], 1, .4); x.restore(); x.fillStyle = 'rgba(255,225,200,.2)'; x.fillRect(0, 0, w, .03 * u) })
    this.plane(3.55, H, this.basic({ map: inner(true) }), -3.55, H / 2, 1.775, 0, PI / 2); this.plane(3.55, H, this.basic({ map: inner(false) }), 4.1, H / 2, 1.775, 0, -PI / 2)
    this.boxes([[1.2, 3.2, .1, -3.0, 1.6, -.5, '#2b2220'], [.16, .05, 3.7, -3.62, H + .02, 1.8, '#b99a8c'], [.16, .05, 3.7, 4.17, H + .02, 1.8, '#8c7a68'], [.1, .5, 3.7, -3.68, H + .3, 1.8, '#5b332d'], [.13, .13, 4.6, -3.56, 3.22, 1.6, '#a3938d'], [.05, .06, 4.57, -3.5, 3.3, 1.6, '#cbbab2'],
      // metal cabinet on the left wall
      [.24, 1.12, .66, -3.42, 1.42, .72, '#a08e70'], [.012, 1.04, .02, -3.295, 1.42, .72, '#5f523e'], [.03, .1, .03, -3.285, 1.38, .63, '#4b4030'], [.05, .5, .05, -3.4, .62, .55, '#6b5c48']])
    this.boxes([[.03, .13, .05, -3.44, 1.86, 1.95, '#ffe6b0'], [.03, .13, .05, 3.99, 1.86, 1.6, '#ffe6b0']])
    // street wall: cool light from the street lamp on the left
    const face = (w, a, b) => this.basic({ map: tex(512, 256, (x, W, h) => { x.fillStyle = lin(x, 0, 0, W, 0, [[0, a], [1, b]]); x.fillRect(0, 0, W, h); x.fillStyle = lin(x, 0, 0, 0, h, [[0, 'rgba(255,255,255,.12)'], [.5, 'rgba(0,0,0,0)'], [1, 'rgba(10,14,24,.42)']]); x.fillRect(0, 0, W, h); grain(x, W, h, .02, 3000); const r = rng(w * .1); x.strokeStyle = 'rgba(20,30,40,.12)'; for (let i = 0; i < 4; i++) { let p = r() * W, y = r() * h; x.beginPath(); x.moveTo(p, y); for (let k = 0; k < 5; k++) { p += (r() - .5) * 26; y += r() * 30; x.lineTo(p, y) } x.stroke() } }) })
    const capL = this.basic({ color: '#c6b6a0' }), capR = this.basic({ color: '#97897a' }), inn = this.basic({ color: '#8c6242' }), part = (w, x, m, c, e) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, 1, .2), [e, e, c, inn, m, inn]); b.position.set(x, .5, 3.6); S.add(b) }
    part(2.95, -2.135, face(2.95, '#a9cbdc', '#86aabd'), capL, this.basic({ color: '#7d7a78' })); part(3.52, 2.42, face(3.52, '#7694a3', '#52697a'), capR, this.basic({ color: '#5c5650' }))
    this.boxes([[.2, .985, .74, -.86, .49, 3.2, '#b7a48f', -.24], [.2, .985, .74, .86, .49, 3.2, '#8f8172', .24]])
    // neighbours' walls
    this.boxes([[12, 1.75, .2, -9.75, .87, 3.6, '#53636f'], [12, .05, .26, -9.75, 1.77, 3.6, '#7b8a94'], [13, 1.7, .2, 10.85, .85, 3.6, '#2f3a45'], [13, .05, .26, 10.85, 1.72, 3.6, '#4b5762'], [.3, 1.86, .32, -3.72, .93, 3.6, '#6f8693'], [.3, 1.8, .32, 4.3, .9, 3.6, '#3c4b57']])
    // the small red gate, hinged on the right
    const g = this.gate = new THREE.Group(); g.position.set(.66, 0, 3.62); S.add(g); const R = '#d8401a', W = 1.3, b = [[.055, 1.1, .055, -.03, .64, 0, R], [.055, 1.1, .055, -W + .03, .64, 0, R], [W, .065, .055, -W / 2, 1.17, 0, R], [W - .06, .045, .045, -W / 2, 1.0, 0, R], [W - .06, .05, .05, -W / 2, .13, 0, R], [.036, .17, .036, -.2, 1.08, 0, R], [.036, .17, .036, -W + .2, 1.08, 0, R]]
    for (let i = 1; i < 8; i++) b.push([.034, .87, .034, -W * i / 8, .565, 0, R]); b.push([.34, .035, .035, -W + .16, .8, .05, '#c4360f'], [.03, .1, .05, -W + .3, .8, .05, '#c4360f'], [.035, .17, .03, -W + .1, .7, .055, '#b8310d', 0], [.09, .035, .03, -W + .13, .62, .055, '#b8310d'])
    this.boxes(b, false, g); g.scale.y = .86; this.boxes([[.03, .14, .06, .68, .95, 3.62, '#8a5a40'], [.03, .14, .06, .68, .35, 3.62, '#8a5a40']])
  }

  street() {
    const S = this.scene, as = this.q > 1 ? 1024 : 512, asphalt = tex(as, as, (x, w, h) => { x.fillStyle = '#33313a'; x.fillRect(0, 0, w, h); grain(x, w, h, .06, this.q > 1 ? 36000 : 9000); const r = rng(.44); for (let i = 0; i < 50; i++) rad(x, r() * w, r() * h, 40 + r() * 130, [[0, `rgba(${r() > .5 ? '85,85,100' : '14,12,20'},.22)`], [1, 'rgba(0,0,0,0)']]) }, true)
    const res = this.q > 1 ? 768 : 320
    this.road = new Reflector(new THREE.PlaneGeometry(90, 40), {
      textureWidth: res, textureHeight: res, clipBias: .002, multisample: 0,
      shader: {
        name: 'Wet', uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, tA: { value: asphalt }, uM: { value: 1 } },
        vertexShader: 'uniform mat4 textureMatrix;varying vec4 vR;varying vec3 vW;void main(){vR=textureMatrix*vec4(position,1.);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
        fragmentShader: `uniform sampler2D tDiffuse,tA;uniform float uM;varying vec4 vR;varying vec3 vW;
          float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
          float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
          void main(){vec3 a=texture2D(tA,vW.xz*.22).rgb;vec2 u=vR.xy/vR.w;float w=smoothstep(.36,.7,n(vW.xz*vec2(.42,.8))*.65+n(vW.xz*1.7)*.35);
            float b=mix(.05,.012,w);vec2 rp=(vec2(n(vW.xz*7.),n(vW.xz*7.+9.))-.5)*mix(.016,.0025,w);vec3 c=vec3(0.);float t=0.;float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
            for(int i=0;i<9;i++){float k=(float(i)+j)/9.-.5;float g=exp(-k*k*5.);c+=min(texture2D(tDiffuse,u+rp+vec2(k*b*.25,k*b*2.2)).rgb,vec3(1.6))*g;t+=g;}c/=t;
            vec3 v=normalize(cameraPosition-vW);float f=mix(.16,1.,pow(1.-max(0.,v.y),3.));
            vec3 o=a*(.42+.25*(1.-w))+c*f*mix(.34,.95,w)*uM;o=mix(o,vec3(.022,.018,.04),smoothstep(13.,32.,length(vW.xz)));
            gl_FragColor=vec4(o,1.);
            #include <colorspace_fragment>
          }`,
      },
    })
    // the reflection is a second drawing of the street, so weaker devices refresh it less often
    const mirror = this.road.onBeforeRender; let n = 0; this.every = this.q > 1 ? 1 : 2; this.road.onBeforeRender = (...a) => { if (this.every && n++ % this.every === 0) mirror.apply(this.road, a) }
    this.road.rotation.x = -Math.PI / 2; this.road.position.set(0, 0, 23.72); S.add(this.road)
    this.boxes([[60, .05, .26, 0, .025, 3.84, '#3c3a42']])
    const wire = this.basic({ color: '#0d0b12' });[[5.7, 4.6, .5], [6.1, 4.9, .65]].forEach(([y, z, sag]) => { const c = new THREE.QuadraticBezierCurve3(new V(-24, y + 1.2, z), new V(0, y - sag * 2, z), new V(24, y + .7, z)); S.add(new THREE.Mesh(new THREE.TubeGeometry(c, 40, .012, 4), wire)) })
  }

  garden() {
    const S = this.scene, r = rng(.61), o = new THREE.Object3D(), c = new THREE.Color()
    // broad upright leaves in the planters, long leaves on the little tree
    const leaf = (w, l, bend, n = 7) => { const g = new THREE.PlaneGeometry(w, l, 2, n), p = g.attributes.position, col = []; for (let i = 0; i < p.count; i++) { const v = p.getY(i) / l + .5, x = p.getX(i), a = x * Math.pow(Math.sin(Math.min(1, v * .93 + .05) * PI), .75) * (v > .5 ? 1.05 - (v - .5) * .5 : 1); p.setXYZ(i, a, v * l * (1 - bend * v * .22), Math.abs(x) * .42 - v * v * bend * l * .55); const m = Math.abs(x) < .001 ? 1.32 : .92; col.push((.62 + v * .4) * m, (.66 + v * .36) * m, (.55 + v * .35) * m) } g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g }
    const lm = this.basic({ vertexColors: true, side: THREE.DoubleSide }), big = [], many = (g, L, cols) => { const im = new THREE.InstancedMesh(g, lm, L.length); L.forEach((s, i) => { o.position.set(s[0], s[1], s[2]); o.rotation.set(s[4], s[3], s[5] || 0, 'YXZ'); o.scale.set(s[6], s[7] ?? s[6], s[6]); o.updateMatrix(); im.setMatrixAt(i, o.matrix); im.setColorAt(i, c.set(cols[Math.floor(r() * cols.length)]).multiplyScalar(.75 + r() * .5)) }); im.frustumCulled = false; S.add(im) }
    ;[-1.32, 1.42].forEach(px => { for (let i = 0; i < 46; i++) { const a = r() * 6.283, out = i < 14, h = out ? .62 + r() * .25 : .55 + r() * .5, sx = (r() - .5) * .9; big.push([px + sx, h, .74 + (r() - .5) * .26, a, out ? -.5 - r() * .5 : -.04 - r() * .2, sx * -.14, .8 + r() * .35, out ? .8 + r() * .3 : 1 + r() * .55]) } })
    many(leaf(.155, .62, .42), big, ['#2e3d1f', '#24331b', '#3c4a22', '#1d2a18', '#56602c'])
    const stems = new THREE.InstancedMesh(new THREE.CylinderGeometry(.007, .011, 1, 5), this.basic({ color: '#2c3819' }), 60); for (let i = 0; i < 60; i++) { o.position.set((i % 2 ? 1.42 : -1.32) + (r() - .5) * .8, .72, .74 + (r() - .5) * .24); o.rotation.set((r() - .5) * .3, 0, (r() - .5) * .3); o.scale.set(1, .55 + r() * .3, 1); o.updateMatrix(); stems.setMatrixAt(i, o.matrix) } S.add(stems)
    // round pot and the frangipani
    const potT = tex(256, 256, (x, w, h) => { x.fillStyle = lin(x, 0, 0, w, 0, [[0, '#6a5038'], [.4, '#a98a68'], [.62, '#8d6f50'], [1, '#4b3724']]); x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(40,22,10,.28)'; for (let i = 0; i < 15; i++) x.fillRect(0, i * h / 15, w, 4) }), prof = [[.001, .6], [.2, .6], [.29, .7], [.315, .86], [.3, 1.1], [.275, 1.1], [.265, 1.04], [.001, 1.04]].map(p => new THREE.Vector2(...p)), pot = new THREE.Mesh(new THREE.LatheGeometry(prof, 36), this.basic({ map: potT })); pot.position.set(3.5, 0, .5); S.add(pot)
    const bark = this.basic({ color: '#6d5238' }), limb = (pts, R) => S.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new V(...p))), 24, R, 7), bark)); limb([[3.5, 1.0, .5], [3.49, 1.3, .5], [3.44, 1.58, .5]], .03); limb([[3.44, 1.56, .5], [3.2, 2.05, .56], [2.86, 2.75, .62], [2.66, 3.12, .66]], .021); limb([[3.44, 1.56, .5], [3.64, 1.8, .52], [3.7, 2.35, .55], [3.6, 2.8, .58], [3.78, 3.12, .62]], .02); limb([[3.62, 2.75, .57], [3.46, 2.95, .55], [3.38, 3.12, .55]], .015)
    const rose = [];[[2.66, 3.12, .66], [3.78, 3.12, .62], [3.38, 3.12, .55], [2.84, 2.86, .62]].forEach(([x, y, z], k) => { for (let i = 0; i < (k === 3 ? 9 : 24); i++) rose.push([x, y + (r() - .5) * .1, z, i * 2.4 + r() * .5, -.35 - r() * 1.5, 0, .85 + r() * .4]) }); many(leaf(.075, .34, 1.1, 5), rose, ['#4d5a2c', '#3b4722', '#66682f', '#2c3a1d'])

    // the big tree over the street: feathery leaves, a few red flowers
    const frond = tex(256, 512, (x, w, h) => { x.strokeStyle = '#fff'; x.lineWidth = 5; x.beginPath(); x.moveTo(w / 2, h); x.quadraticCurveTo(w / 2 + 10, h / 2, w / 2, 8); x.stroke(); for (let i = 0; i < 17; i++) { const y = h - 40 - i * 27, l = 104 * Math.sin((i + 3) / 21 * PI) + 14;[-1, 1].forEach(d => { for (let k = 0; k < 9; k++) { const t = (k + 1) / 9; x.save(); x.translate(w / 2 + d * l * t, y - 26 * t); x.rotate(d * .5); x.fillStyle = `rgb(${200 + k * 5},255,${190 + k * 4})`; x.beginPath(); x.ellipse(0, 0, 6.6, 12, 0, 0, 7); x.fill(); x.restore() } }) } })
    frond.anisotropy = 8
    const flower = tex(128, 128, (x) => { x.translate(64, 64); for (let i = 0; i < 5; i++) { x.rotate(6.283 / 5); x.fillStyle = lin(x, 0, 0, 0, -58, [[0, '#ff9a3d'], [.3, '#f2361f'], [1, '#c81414']]); x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(-32, -26, -26, -58, 0, -56); x.bezierCurveTo(26, -58, 32, -26, 0, 0); x.fill() } })
    const fg = new THREE.PlaneGeometry(.34, .68); fg.translate(0, .34, 0); this.branches = []; const fm = this.basic({ map: frond, alphaTest: .22, alphaToCoverage: true, side: THREE.DoubleSide }), wm = this.basic({ map: flower, alphaTest: .4, alphaToCoverage: true, side: THREE.DoubleSide }), bm = this.basic({ color: '#171115' })
    const bough = (x, y, z, dir, n, len, sc, cols, red) => {
      const g = new THREE.Group(); g.position.set(x, y, z); const F = [], P = []
      for (let i = 0; i < n; i++) { const t = .08 + r() * .92, px = dir * len * t, py = -.34 * len * t * t * .6 + (r() - .5) * .4, pz = (r() - .5) * 1.4; F.push([px, py, pz]); if (r() < red) for (let k = 0; k < 3; k++) P.push([px + (r() - .5) * .3, py + (r() - .5) * .2, pz + (r() - .5) * .3 + .1]) }
      const a = new THREE.InstancedMesh(fg, fm, F.length), b = new THREE.InstancedMesh(new THREE.PlaneGeometry(.13, .13), wm, Math.max(1, P.length))
      F.forEach((p, i) => { o.position.set(...p); o.rotation.set(1.2 + r() * 1.3, r() * 6.283, (r() - .5) * 1.1); o.scale.setScalar(sc * (.8 + r() * .7)); o.updateMatrix(); a.setMatrixAt(i, o.matrix); a.setColorAt(i, c.set(cols[i % cols.length])) }); o.scale.setScalar(0); o.updateMatrix(); b.setMatrixAt(0, o.matrix)
      P.forEach((p, i) => { o.position.set(...p); o.rotation.set((r() - .5) * 1.5, (r() - .5) * 1.5, r() * 6); o.scale.setScalar(.7 + r() * .6); o.updateMatrix(); b.setMatrixAt(i, o.matrix); b.setColorAt(i, c.setScalar(.4 + r() * .45)) })
      const cv = new THREE.QuadraticBezierCurve3(new V(-dir * .8, .3, 0), new V(dir * len * .5, .1, 0), new V(dir * len, -.2 * len, 0)); g.add(new THREE.Mesh(new THREE.TubeGeometry(cv, 20, .035, 5), bm), a, b); a.frustumCulled = b.frustumCulled = false; S.add(g); this.branches.push(g)
    }
    const cool = ['#1f333d', '#192a33', '#2b434b', '#142229'], dim = ['#262b1a', '#1e2317', '#34361e', '#171b13'], mix = ['#1e2a2a', '#1d2318', '#2a3220', '#151c1c'], n = this.q > 1 ? 1 : .7
    bough(-6.4, 5.35, 3.2, 1, Math.round(230 * n), 4.6, 1.2, cool, .03); bough(-2.6, 5.5, 2.6, 1, Math.round(230 * n), 4.4, 1.15, dim, .04); bough(6.9, 5.3, 3, -1, Math.round(250 * n), 4.6, 1.2, dim, .07); bough(2.4, 5.75, 3.6, -1, Math.round(190 * n), 4.6, 1.15, mix, .03)
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(.17, .26, 7, 10), bm); trunk.position.set(7.2, 3.4, 4.4); trunk.rotation.z = .08; S.add(trunk)
    // red petals on the paving, and a few still falling
    const pg = new THREE.PlaneGeometry(.045, .06), gp = new THREE.InstancedMesh(pg, this.basic({ side: THREE.DoubleSide }), 90)
    for (let i = 0; i < 90; i++) { const inC = i < 62; o.position.set(inC ? -2.6 + r() * 5.2 : -5 + r() * 10, inC ? .06 : .02, inC ? .7 + r() * 2.7 : 4.2 + r() * 4); o.rotation.set(-PI / 2 + (r() - .5) * .4, 0, r() * 6); o.scale.setScalar(.6 + r() * .7); o.updateMatrix(); gp.setMatrixAt(i, o.matrix); gp.setColorAt(i, c.set(r() > .3 ? '#b8261a' : '#dd5230').multiplyScalar(.55 + r() * .5)) } S.add(gp)
    this.fall = new THREE.InstancedMesh(pg, this.basic({ color: '#d8301f', side: THREE.DoubleSide }), 12); this.fall.frustumCulled = false; this.fd = Array.from({ length: 12 }, () => [(r() - .5) * 8, r() * 5, 1 + r() * 4.5, r() * 6, .18 + r() * .16]); S.add(this.fall); this.fall.layers.set(1); this.o = o
  }

  // lights: 0 closed .. 1 open · power: 0..1 progress of the sign switching on
  update(dt, still) {
    this.t += still ? 0 : dt; const t = this.t, k = this.lights
    this.inside.forEach(m => m.color.copy(m.userData.c).multiplyScalar(.16 + .84 * k))
    const q = this.power * 1.2, v = q >= 1 ? 1 : [0, 1, .15, .9, .2, 0, .8, .4, 1, .9][Math.floor(q * 10)]; this.on[0].forEach(m => { m.opacity = v }); this.on[1][0].opacity = v * .55; this.on[2].visible = v < 1
    this.man.update(dt, this.greet, this.look || 0, still)
    this.branches.forEach((g, i) => { g.rotation.z = Math.sin(t * .6 + i * 1.7) * .012; g.rotation.x = Math.sin(t * .43 + i) * .01 })
    this.fd.forEach((d, i) => { const y = ((d[1] - t * d[4]) % 5 + 5) % 5, o = this.o; o.position.set(d[0] + Math.sin(t * .8 + d[3]) * .35, y + .06, d[2] + Math.cos(t * .5 + d[3]) * .2); o.rotation.set(t * 1.1 + d[3], t * .7, d[3]); o.scale.setScalar(1); o.updateMatrix(); this.fall.setMatrixAt(i, o.matrix) }); this.fall.instanceMatrix.needsUpdate = true
  }
  openGate(a) { this.gate.rotation.y = -a * 1.72 }
  openDoor(a) { this.door.rotation.y = -a * 2.25 }
}
