// The man behind the counter: a cartoon character in the shop's uniform. He waves and says hi when the door opens.
import * as THREE from 'three'
const P = [[.8, .2, .145], [1, .208, .15], [1.15, .226, .152], [1.26, .25, .146], [1.33, .252, .13], [1.385, .218, .108], [1.425, .145, .09], [1.46, .082, .074]] // y, half width, half depth
const at = y => { let i = 0; while (i < P.length - 2 && y > P[i + 1][0]) i++; const a = P[i], b = P[i + 1], t = Math.min(1, Math.max(0, (y - a[0]) / (b[0] - a[0]))), s = t * t * (3 - 2 * t) * .5 + t * .5; return [a[1] + (b[1] - a[1]) * s, a[2] + (b[2] - a[2]) * s] }
const E = 2.35, front = (x, y) => { const [w, d] = at(y); return d * Math.pow(Math.max(0, 1 - Math.pow(Math.min(1, Math.abs(x) / w), E)), 1 / E) }
function grid(nu, nv, fn) { const p = [], uv = [], ix = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { p.push(...fn(i / nu, j / nv)); uv.push(i / nu, j / nv) } for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; ix.push(a, a + 1, b + 1, a, b + 1, b) } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g }
const pic = (w, h, fn, k = 1) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k)); const x = c.getContext('2d'); x.scale(k, k); fn(x, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = k < 1 ? 4 : 8; return t }
const ORANGE = '#ff6312', SKIN = '#c78d66', DARK = '#1b1210', POLO = '#f1e3d0'

export class Man {
  constructor(quality = 2) {
    const qk = quality > 1 ? 1 : .5
    const g = this.group = new THREE.Group(), body = this.body = new THREE.Group(); g.add(body); this.mats = []; this.g = 0; this.t = 0; this.blink = 2
    const m = (color, roughness = .7, o = {}) => { const k = new THREE.MeshStandardMaterial({ color, roughness, envMapIntensity: .85, ...o }); k.userData.c = k.color.clone(); this.mats.push(k); return k }
    const add = (geo, mat, x = 0, y = 0, z = 0, to = body) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); to.add(o); return o }
    const polo = m(POLO, .85, { side: THREE.DoubleSide }), polo2 = m('#e2d0b8', .85, { side: THREE.DoubleSide }), skin = m(SKIN, .55), hair = m(DARK, .8), orange = m(ORANGE, .72, { side: THREE.DoubleSide })

    // shirt
    add(grid(40, 26, (u, v) => { const y = .8 + v * .66, [w, d] = at(y), a = u * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), f = (n) => Math.sign(n) * Math.pow(Math.abs(n), 2 / E); return [-w * f(c), y, d * f(s)] }), polo)
    add(new THREE.CylinderGeometry(.07, .08, .15, 24), skin, 0, 1.485, 0)
    ;[-1, 1].forEach(s => add(grid(6, 6, (u, v) => { const x = s * (.012 + u * (.082 - v * .028)), y = 1.452 - v * .085 - (1 - u) * v * .03 + u * .004; return [x, y, front(x * .9, Math.min(1.43, y)) + .02 - v * .004] }), polo2))
    const ring = add(new THREE.TorusGeometry(.085, .0125, 10, 36), polo2, 0, 1.447, -.006); ring.rotation.x = Math.PI / 2 + .16; ring.scale.z = 1.5
    // apron with the shop's name
    const cloth = pic(1024, 1024, (x, w, h) => { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(0,0,0,.09)'; x.fillRect(0, 0, w, 14); for (let i = 0; i < 9; i++) { const g = x.createLinearGradient(i * 130, 0, i * 130 + 90, 60); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.5, 'rgba(0,0,0,.05)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h) } }, qk)
    const hw = y => y < 1.12 ? .198 - (y - .8) * .06 : .179 - .078 * Math.pow((y - 1.12) / .18, .72)
    const apronG = grid(26, 26, (u, v) => { const yTop = 1.3 - .018 * Math.sin(u * Math.PI), y = .8 + v * (yTop - .8), x = (u - .5) * 2 * hw(Math.min(1.3, y)); return [x, y, front(x, y) + .013] })
    add(apronG, m(ORANGE, .78, { map: cloth, side: THREE.DoubleSide }))
    const name = pic(1024, 256, (x, w, h) => { x.fillStyle = '#fff'; x.font = '800 210px "Nunito Sans", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('FRIDAY', w / 2, h / 2 + 12, w - 40) }, qk)
    add(grid(20, 3, (u, v) => { const x = (u - .5) * .225, y = 1.142 + v * .056; return [x, y, front(x, y) + .0155] }), m('#ffffff', .8, { map: name, transparent: true, alphaTest: .05, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }))
    ;[-1, 1].forEach(s => add(grid(2, 16, (u, v) => { const y = 1.285 + v * .165, x = s * (.094 - .012 * Math.sin(v * 3.1) - v * v * .024) + (u - .5) * .027; return [x, y, front(Math.abs(x) * .96, Math.min(1.44, y)) + .017 + v * .016] }), orange))

    // head
    const H = this.head = new THREE.Group(); H.position.set(0, 1.688, .012); H.scale.setScalar(1.13); body.add(H)
    const face = pic(1024, 1024, (x, w, h) => {
      const X = v => w / 2 + v * w / 2, Y = v => h / 2 - v * h / 2, blob = (cx, cy, rx, ry, col) => { x.save(); x.translate(X(cx), Y(cy)); x.scale(rx * w / 2, ry * h / 2); const g = x.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, col); g.addColorStop(1, col.replace(/[\d.]+\)$/, '0)')); x.fillStyle = g; x.fillRect(-1, -1, 2, 2); x.restore() }
      x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); blob(-.42, -.12, .3, .24, 'rgba(255,150,110,.3)'); blob(.42, -.12, .3, .24, 'rgba(255,150,110,.3)'); blob(0, .3, .5, .3, 'rgba(255,240,215,.35)')
      blob(-.36, .1, .25, .17, 'rgba(90,40,25,.42)'); blob(.36, .1, .25, .17, 'rgba(90,40,25,.42)')
      // short beard and moustache
      let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647, bn = qk < 1 ? 7500 : 26000, bs = qk < 1 ? 1.8 : 1
      for (let i = 0; i < bn; i++) { const a = r() * 2 - 1, b = -1 + r() * 1.2, jaw = -.34 - .16 * Math.cos(a * 2.6) + (Math.abs(a) > .62 ? (Math.abs(a) - .62) * 1.7 : 0), lip = Math.hypot(a / .3, (b + .455) / .1), mo = Math.hypot(a / .33, (b + .315) / .075); let d = Math.max(0, Math.min(1, (jaw - b) * 6)); if (mo < 1) d = Math.max(d, 1 - mo * mo); if (lip < 1) d *= .06; if (r() < d * .95) { x.fillStyle = `rgba(${26 + r() * 22 | 0},${15 + r() * 12 | 0},${11 + r() * 8 | 0},${.34 + r() * .4})`; x.fillRect(X(a), Y(b), (2 + r() * 2.5) * bs, (3 + r() * 5) * bs) } }
      // eyebrows and a closed smile
      x.lineCap = 'round'; x.strokeStyle = '#1d120e'; [-1, 1].forEach(k => { x.lineWidth = 25; x.beginPath(); x.moveTo(X(k * .19), Y(.225)); x.quadraticCurveTo(X(k * .37), Y(.315), X(k * .57), Y(.215)); x.stroke() })
      x.strokeStyle = '#8f4436'; x.lineWidth = 30; x.beginPath(); x.moveTo(X(-.2), Y(-.425)); x.quadraticCurveTo(X(0), Y(-.525), X(.2), Y(-.425)); x.stroke(); x.strokeStyle = '#4c1d17'; x.lineWidth = 7; x.beginPath(); x.moveTo(X(-.235), Y(-.4)); x.quadraticCurveTo(X(0), Y(-.5), X(.235), Y(-.4)); x.stroke()
    }, qk)
    const hg = new THREE.SphereGeometry(1, 56, 44), hp = hg.attributes.position, hu = hg.attributes.uv
    const bend = (x, y, z) => { const j = y < 0 ? 1 - .2 * Math.pow(-y, 1.8) : 1 - .05 * y * y; return [x * j * .13, y * .162 + (y < -.7 ? .006 : 0), (z > 0 ? z * (y < 0 ? 1 - .06 * y : 1) : z) * .137] }
    for (let i = 0; i < hp.count; i++) { const x = hp.getX(i), y = hp.getY(i), z = hp.getZ(i); hu.setXY(i, .5 + x * .5, .5 + y * .5); hp.setXYZ(i, ...bend(x, y, z)) } hg.computeVertexNormals()
    add(hg, m(SKIN, .56, { map: face }), 0, 0, 0, H)
    const on = (x, y, o = 0) => { const p = bend(x, y, Math.sqrt(Math.max(0, 1 - x * x - y * y))); return new THREE.Vector3(p[0], p[1], p[2] + o) }
    ;[-1, 1].forEach(s => { const e = add(new THREE.SphereGeometry(.03, 16, 12), skin, s * .13, -.004, -.012, H); e.scale.set(.42, 1.15, .75) })
    const nose = add(new THREE.SphereGeometry(.021, 18, 14), skin, 0, -.026, on(0, -.15).z + .002, H); nose.scale.set(1.12, .9, 1); const br = add(new THREE.CapsuleGeometry(.0105, .042, 4, 10), skin, 0, .008, on(0, .05).z - .002, H); br.rotation.x = -.16
    const lidM = m('#a06a4a', .6), white = m('#fffdf8', .25), iris = m('#22120b', .15), glint = new THREE.MeshBasicMaterial({ color: '#fff', toneMapped: false })
    this.eyes = [-1, 1].map(s => { const e = new THREE.Group(); e.position.copy(on(s * .35, .075, -.0125)); const w = add(new THREE.SphereGeometry(.0235, 20, 16), white, 0, 0, 0, e); w.rotation.y = s * .28; w.scale.set(1.16, .84, .82); add(new THREE.SphereGeometry(.0142, 18, 14), iris, s * .0022, -.0008, .0098, e).scale.set(1, 1, .72); add(new THREE.SphereGeometry(.0036, 8, 8), glint, s * .0022 + .0048, .0052, .0192, e); const lid = add(new THREE.SphereGeometry(.0252, 20, 10, 0, Math.PI * 2, 0, Math.PI * .27), lidM, 0, 0, 0, e); lid.rotation.set(.22, s * .28, 0); lid.scale.set(1.17, .88, .86); e.scale.setScalar(1.12); e.userData.s = 1.12; H.add(e); return e })
    const grin = pic(512, 256, (x, w, h) => { x.fillStyle = '#5a1712'; x.beginPath(); x.moveTo(30, 52); x.quadraticCurveTo(w / 2, 96, w - 30, 52); x.quadraticCurveTo(w - 70, 236, w / 2, 240); x.quadraticCurveTo(70, 236, 30, 52); x.fill(); x.save(); x.clip(); x.fillStyle = '#fffaf2'; x.beginPath(); x.moveTo(30, 40); x.quadraticCurveTo(w / 2, 84, w - 30, 40); x.lineTo(w - 60, 112); x.quadraticCurveTo(w / 2, 156, 60, 112); x.fill(); x.fillStyle = '#c4564c'; x.beginPath(); x.ellipse(w / 2, 236, 96, 48, 0, 0, 7); x.fill(); x.restore(); x.strokeStyle = '#7e3a2d'; x.lineWidth = 12; x.stroke() }, qk)
    this.grin = add(grid(16, 8, (u, v) => { const p = on((u - .5) * .56, -.6 + v * .27, .0035); return [p.x, p.y, p.z] }), m('#ffffff', .6, { map: grin, transparent: true, alphaTest: .1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 0, 0, 0, H)
    const hs = add(new THREE.SphereGeometry(1, 36, 24, 0, Math.PI * 2, 0, Math.PI * .56), hair, 0, .006, -.012, H); hs.scale.set(.1365, .15, .1375); hs.rotation.x = -.42
    // cap: "freshly made." on the front
    const capT = pic(2048, 512, (x, w, h) => { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(120,30,0,.25)'; x.lineWidth = 4; for (let i = 0; i < 6; i++) { const u = (.25 + i / 6) % 1 * w; x.beginPath(); x.moveTo(u, 0); x.lineTo(u, h); x.stroke() } x.fillStyle = 'rgba(120,30,0,.12)'; x.fillRect(0, h - 26, w, 26) }, qk)
    const word = pic(1024, 256, (x, w, h) => { x.fillStyle = '#fff'; x.font = '800 158px "Nunito Sans", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('freshly made.', w / 2, h / 2, w - 30) }, qk)
    const C = new THREE.Group(); C.position.set(0, .064, -.006); C.rotation.x = .1; H.add(C); const cs = [.1405, .118, .15]
    const cap = add(new THREE.SphereGeometry(1, 48, 24, 0, Math.PI * 2, 0, Math.PI * .5), m(ORANGE, .75, { map: capT }), 0, 0, 0, C); cap.scale.set(...cs)
    add(new THREE.SphereGeometry(.01, 12, 8), orange, 0, .118, 0, C)
    add(grid(20, 5, (u, v) => { const a = (u - .5) * 1.12, b = .36 + v * .36; return [Math.sin(a) * Math.cos(b) * cs[0] * 1.012, Math.sin(b) * cs[1] * 1.012, Math.cos(a) * Math.cos(b) * cs[2] * 1.012] }), m('#ffffff', .8, { map: word, transparent: true, alphaTest: .05, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 0, 0, 0, C)
    const brim = (o, mat) => add(grid(28, 7, (u, v) => { const q = u * 2 - 1, a = q * 1.12, r = v * .092 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(q), 2.6)), .55); return [Math.sin(a) * (cs[0] * 1.004 + r * .12), .002 - r * .1 - q * q * r * .3 + o, Math.cos(a) * cs[2] * 1.004 + r] }), mat, 0, 0, 0, C)
    brim(0, orange); brim(-.004, m('#c23a06', .85, { side: THREE.DoubleSide }))

    // arms. The one on the left of the picture does the waving.
    const arm = s => {
      const up = new THREE.Group(); up.position.set(s * .205, 1.318, -.004); body.add(up); add(new THREE.CylinderGeometry(.08, .086, .19, 26, 1, true), polo, 0, -.095, 0, up); add(new THREE.SphereGeometry(.08, 26, 18), polo, 0, 0, 0, up); const cuff = add(new THREE.TorusGeometry(.0845, .006, 8, 30), polo2, 0, -.186, 0, up); cuff.rotation.x = Math.PI / 2
      add(new THREE.CapsuleGeometry(.054, .17, 8, 20), skin, 0, -.185, 0, up); const lo = new THREE.Group(); lo.position.y = -.275; up.add(lo); const f = add(new THREE.CylinderGeometry(.053, .035, .235, 20), skin, 0, -.115, 0, lo); add(new THREE.SphereGeometry(.053, 20, 14), skin, 0, 0, 0, lo); f.scale.z = .92
      const hd = new THREE.Group(); hd.position.y = -.245; lo.add(hd); add(new THREE.SphereGeometry(.044, 18, 14), skin, 0, -.032, 0, hd).scale.set(1, 1.08, .52);[-.029, -.0098, .0098, .029].forEach((x, i) => { const n = add(new THREE.CapsuleGeometry(.0098, [.044, .054, .052, .04][i], 4, 10), skin, x * 1.05, -.096 - [0, .006, .005, -.004][i], 0, hd); n.rotation.z = x * 5 })
      const th = add(new THREE.CapsuleGeometry(.0115, .036, 4, 10), skin, s * .051, -.04, .004, hd); th.rotation.z = s * .72; return { up, lo, hd }
    }
    this.R = arm(-1); this.L = arm(1); this.R.up.rotation.order = this.L.up.rotation.order = 'ZXY'

    // the speech bubble
    const say = pic(512, 448, (x, w) => { const r = 86; x.shadowColor = 'rgba(40,10,0,.35)'; x.shadowBlur = 22; x.shadowOffsetY = 8; x.fillStyle = '#fff'; x.beginPath(); x.moveTo(40 + r, 34); x.lineTo(w - 40 - r, 34); x.quadraticCurveTo(w - 40, 34, w - 40, 34 + r); x.lineTo(w - 40, 316 - r); x.quadraticCurveTo(w - 40, 316, w - 40 - r, 316); x.lineTo(200, 316); x.quadraticCurveTo(160, 384, 78, 408); x.quadraticCurveTo(116, 362, 112, 314); x.quadraticCurveTo(40, 304, 40, 316 - r); x.lineTo(40, 34 + r); x.quadraticCurveTo(40, 34, 40 + r, 34); x.fill(); x.shadowColor = 'transparent'; x.fillStyle = '#e63c0c'; x.font = '800 218px "Nunito Sans", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('hi', w / 2, 184) }, qk)
    this.bubble = new THREE.Sprite(new THREE.SpriteMaterial({ map: say, transparent: true, depthWrite: false, toneMapped: false })); this.bubble.position.set(.3, 2.03, .12); this.bubble.renderOrder = 6; g.add(this.bubble)
    // something simple to tap
    this.hit = new THREE.Mesh(new THREE.BoxGeometry(.62, 1.2, .4), new THREE.MeshBasicMaterial({ visible: false })); this.hit.position.y = 1.4; g.add(this.hit)
    this.pose(0, 0)
  }
  pose(k, wave) {
    const e = k * k * (3 - 2 * k), R = this.R, L = this.L
    R.up.rotation.z = -.13 - e * 1.72; R.up.rotation.x = -.1 - e * .16; R.lo.rotation.z = -e * 1.2 + wave * .3 * e; R.lo.rotation.x = -.76 * (1 - e); R.hd.rotation.z = wave * .24 * e; R.hd.rotation.x = -.5 * (1 - e)
    L.up.rotation.z = .14; L.up.rotation.x = -.16; L.lo.rotation.x = -.72; L.hd.rotation.x = -.5
  }
  // want: 1 while he should be saying hi
  update(dt, want, look = 0, still) {
    this.t += dt; const t = this.t; this.g += (want - this.g) * (still ? 1 : 1 - Math.exp(-dt * 6)); const k = Math.min(1, Math.max(0, this.g))
    this.pose(k, still ? 0 : Math.sin(t * 9.2)); this.grin.visible = k > .35
    const pop = still ? k : k + Math.sin(k * Math.PI) * .22; this.bubble.scale.set(.46 * pop + .0001, .4025 * pop + .0001, 1); this.bubble.visible = k > .03; this.bubble.position.y = 2.03 + (still ? 0 : Math.sin(t * 2.1) * .008)
    if (still) return
    this.head.rotation.set(-.03 + Math.sin(t * .8) * .016 - k * .03, look + Math.sin(t * .37) * .05 * (1 - k), k * .075 + Math.sin(t * .6) * .012); this.body.position.y = Math.sin(t * 1.6) * .0022; this.body.rotation.z = k * -.018
    this.blink -= dt; if (this.blink < -.12) this.blink = 2.2 + Math.random() * 2.6; const b = this.blink < 0 ? .12 : 1; this.eyes.forEach(e => { e.scale.y = b * e.userData.s })
  }
}
