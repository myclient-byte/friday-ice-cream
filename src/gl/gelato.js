import * as THREE from 'three'
import { W, D, rng } from './bake.js'

const HEAD = /* glsl */`
uniform sampler2D hA,hB;uniform float uT;uniform vec2 uDim;varying vec2 vH;
float gez(float x){return x<.5?4.*x*x*x:1.-pow(-2.*x+2.,3.)/2.;}
float gT(vec2 u){return clamp(uT*1.55-u.x*.55,0.,1.);}
float gH(vec2 u){float t=gT(u);float a=1.-gez(min(1.,t/.42)),b=gez(max(0.,(t-.42)/.58));
  return (texture2D(hA,u).r+.1)*a+(texture2D(hB,u).r+.1)*b-.1+.035*sin(u.x*17.+t*14.)*sin(3.14159*t);}
`
// One surface that can melt flat and rise again as another flavour, swept from left to right.
export function gelatoMaterial(disc = false, light = false) {
  const u = { hA: { value: null }, hB: { value: null }, cA: { value: null }, cB: { value: null }, uT: { value: 1 }, uDim: { value: new THREE.Vector2(disc ? 2.08 : W, disc ? 2.08 : D) } }
  const m = light ? new THREE.MeshStandardMaterial({ roughness: .46, envMapIntensity: .8 }) : new THREE.MeshPhysicalMaterial({ roughness: .5, clearcoat: .22, clearcoatRoughness: .38, envMapIntensity: .8 })
  m.userData.u = u
  m.customProgramCacheKey = () => light ? 'gelato-light' : 'gelato'
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u)
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + HEAD)
      .replace('#include <begin_vertex>', 'vH=position.xz/uDim+.5;vec3 transformed=vec3(position.x,position.y+gH(vH),position.z);')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform mat3 normalMatrix;uniform sampler2D cA,cB;' + HEAD)
      .replace('#include <color_fragment>', `
        float gt=gT(vH);float gm=smoothstep(.2,.56,gt);vec4 ga=texture2D(cA,vH),gb=texture2D(cB,vH);vec4 gc=mix(ga,gb,gm);
        vec3 gcol=gc.rgb*gc.rgb;float flatn=sin(3.14159*gt);float gao=mix(gc.a,1.,flatn*.75);
        vec4 gx=mix(texture2D(hA,vH),texture2D(hB,vH),gm);diffuseColor.rgb=gcol;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(mix(roughness,.24,gx.b*.8),.16,gx.g);')
      .replace('#include <normal_fragment_begin>', `#include <normal_fragment_begin>
        {vec2 e=vec2(1.)/vec2(textureSize(hB,0));vec2 w=e*uDim*2.;
        float hx=gH(vH+vec2(e.x,0.))-gH(vH-vec2(e.x,0.)),hz=gH(vH+vec2(0.,e.y))-gH(vH-vec2(0.,e.y));
        normal=normalize(normalMatrix*normalize(vec3(-hx/w.x,1.,-hz/w.y)));nonPerturbedNormal=normal;}`)
      .replace('#include <aomap_fragment>', `
        vec3 bounce=pow(vec3(gao),1.-gcol*.75);reflectedLight.directDiffuse*=bounce;reflectedLight.indirectDiffuse*=bounce;
        reflectedLight.directSpecular*=gao;reflectedLight.indirectSpecular*=gao*gao;reflectedLight.indirectDiffuse+=gcol*bounce*.2;`)
  }
  return m
}

export function gelatoGeometry(nx, nz, disc) {
  if (disc) { const g = new THREE.RingGeometry(.0001, 1.02, nx, nz); g.rotateX(-Math.PI / 2); return g }
  const g = new THREE.PlaneGeometry(W, D, nx, nz); g.rotateX(-Math.PI / 2)
  const p = g.attributes.position, q = .4, cx = W / 2 - q, cz = D / 2 - q
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), z = p.getZ(i); const ax = Math.abs(x) - cx, az = Math.abs(z) - cz
    if (ax > 0 && az > 0) { const m = Math.max(ax, az) / Math.hypot(ax, az); x = Math.sign(x) * (cx + ax * m); z = Math.sign(z) * (cz + az * m); p.setXYZ(i, x, 0, z) }
  }
  return g
}

/* ---------- toppings ---------- */
const G = {}, M = {}
function lump(r, amt, seg = 12, flat = 1) {
  const g = new THREE.SphereGeometry(r, seg, Math.round(seg * .75)), p = g.attributes.position
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) / r, y = p.getY(i) / r, z = p.getZ(i) / r, s = r * (1 + amt * (Math.sin(x * 5 + y * 3) * .5 + Math.sin(y * 7 - z * 4) * .35 + Math.sin(z * 6 + x * 2) * .3)); p.setXYZ(i, x * s, y * s * flat, z * s) }
  g.computeVertexNormals(); return g
}
function merge(list) {
  let n = 0, ni = 0; list.forEach(g => { n += g.attributes.position.count; ni += g.index.count })
  const p = new Float32Array(n * 3), nn = new Float32Array(n * 3), ix = new Uint32Array(ni); let o = 0, k = 0
  list.forEach(g => { p.set(g.attributes.position.array, o * 3); nn.set(g.attributes.normal.array, o * 3); for (const i of g.index.array) ix[k++] = i + o; o += g.attributes.position.count })
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nn, 3)); g.setIndex(new THREE.BufferAttribute(ix, 1)); return g
}
function initTop() {
  G.nuts = lump(.058, .22, 10, .72); G.pista = lump(.052, .16, 10, .66); G.crumbs = lump(.066, .4, 7, .85); G.brownie = lump(.08, .34, 7, .8)
  G.cherries = lump(.115, .05, 22, .82)
  const rb = []; for (let y = 0; y < 5; y++) { const n = [9, 9, 8, 6, 3][y], R = [.092, .092, .078, .054, .022][y]; for (let k = 0; k < n; k++) { const t = k / n * 6.283 + y * .35, s = new THREE.SphereGeometry(.036, 9, 7); s.translate(Math.cos(t) * R, y * .043 - .03, Math.sin(t) * R); rb.push(s) } } G.raspberries = merge(rb)
  const bb = lump(.105, .02, 20, .9), cr = new THREE.TorusGeometry(.036, .013, 6, 14); cr.rotateX(Math.PI / 2); cr.translate(0, .088, 0); G.blueberries = merge([bb, cr])
  const curl = () => { const g = new THREE.CylinderGeometry(.034, .03, .15, 12, 1, true, 0, 4.3); g.rotateZ(Math.PI / 2); return g }; G.curls = curl(); G.white = G.curls
  class Arc extends THREE.Curve { getPoint(t, o = new THREE.Vector3()) { const a = t * 2.4 - 1.2; return o.set(Math.sin(a) * .11, Math.cos(a) * .05, Math.sin(a * 2) * .02) } }
  G.peel = new THREE.TubeGeometry(new Arc(), 14, .016, 6)
  const std = (roughness, o = {}) => new THREE.MeshPhysicalMaterial({ color: '#fff', roughness, envMapIntensity: .8, side: THREE.DoubleSide, ...o })
  M.nuts = M.pista = M.crumbs = std(.68); M.brownie = std(.75); M.cherries = std(.1, { clearcoat: 1, clearcoatRoughness: .06 }); M.raspberries = std(.34, { clearcoat: .5, clearcoatRoughness: .2 })
  M.blueberries = std(.55, { clearcoat: .15 }); M.curls = M.white = std(.42, { clearcoat: .25 }); M.peel = std(.3, { clearcoat: .8, clearcoatRoughness: .2 })
}
const TINT = {
  nuts: ['#e2b877', '#c98a45', '#f0d6a2', '#a8642c'], pista: ['#9fb04f', '#c4cf7c', '#7c8d38', '#8a5a4a'], crumbs: ['#e8cfa0', '#d4ab6c', '#c08a4a'], brownie: ['#3a1d10', '#4d2917', '#2a130a'],
  cherries: ['#3a0512', '#4d0818'], raspberries: ['#c2193f', '#d32a4e'], blueberries: ['#2c2f5e', '#3b3f74', '#232447'], curls: ['#3a1c10', '#54301c'], white: ['#fff3dc', '#f6e3bf'], peel: ['#f08a12', '#e06a06', '#f7a634'],
}
const O = new THREE.Object3D(), UP = new THREE.Vector3(0, 1, 0), N = new THREE.Vector3(), C = new THREE.Color(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), E = new THREE.Euler()
export function toppings(set, simple = false) {
  if (!G.nuts) initTop()
  const grp = new THREE.Group(), by = {}
  set.bits.forEach(b => (by[b.kind] ||= []).push(b))
  for (const kind in by) {
    let list = by[kind]; if (simple && list.length > 46) list = list.slice(0, 46)
    const im = new THREE.InstancedMesh(G[kind], M[kind], list.length), big = list[0].R > .1
    list.forEach((b, i) => {
      N.set(b.nx, b.ny * (big ? 2.4 : 1.2), b.nz).normalize(); Q.setFromUnitVectors(UP, N)
      E.set(big || kind === 'curls' || kind === 'white' || kind === 'peel' ? (b.b - .5) * .7 : b.b * 6, b.a, (b.c - .5) * .8); Q2.setFromEuler(E); Q.multiply(Q2)
      O.quaternion.copy(Q); O.scale.setScalar(b.s); O.position.set(b.x, b.y + b.R * b.s * (big ? .52 : .34), b.z); O.updateMatrix(); im.setMatrixAt(i, O.matrix)
      im.setColorAt(i, C.set(TINT[kind][i % TINT[kind].length]))
    })
    im.frustumCulled = false; grp.add(im)
  }
  grp.userData.free = () => grp.children.forEach(c => c.dispose())
  return grp
}

/* ---------- hardware ---------- */
// letters drawn one by one, because Safari has no letter-spacing on canvas
export function spaced(x, sp) {
  for (const k of ['fillText', 'strokeText']) { const o = x[k].bind(x); x[k] = (t, cx, y) => { const c = [...t], w = c.map(l => x.measureText(l).width); let p = cx - (w.reduce((a, b) => a + b, 0) + sp * (c.length - 1)) / 2; const al = x.textAlign; x.textAlign = 'left'; c.forEach((l, i) => { o(l, p, y); p += w[i] + sp }); x.textAlign = al } }
  return () => { delete x.fillText; delete x.strokeText }
}
export function rrect(w, d, r) { const s = new THREE.Shape(), x = -w / 2, y = -d / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + d - r); s.quadraticCurveTo(x + w, y + d, x + w - r, y + d); s.lineTo(x + r, y + d); s.quadraticCurveTo(x, y + d, x, y + d - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s }
const flatEx = (sh, h, b, c = 14) => { const g = new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelSegments: 3, curveSegments: c }); g.rotateX(-Math.PI / 2); return g }
export const steel = new THREE.MeshStandardMaterial({ color: '#cfd0d2', metalness: 1, roughness: .17, side: THREE.DoubleSide })
export const whitePlastic = new THREE.MeshPhysicalMaterial({ color: '#f4f2ee', roughness: .35, clearcoat: .4 })
let wallG, rimG, bladeG, handleG, pinG, cardG
function initHardware() {
  if (!wallG) {
    const wl = rrect(W + .1, D + .1, .42); wl.holes.push(rrect(W + .02, D + .02, .38)); wallG = flatEx(wl, 1, 0)
    const rm = rrect(W + .36, D + .36, .52); rm.holes.push(rrect(W + .03, D + .03, .38)); rimG = flatEx(rm, .03, .02)
  }
  if (!pinG) pinG = new THREE.CylinderGeometry(.016, .016, .7, 8)
}
export function panHardware(depth = 1) {
  initHardware()
  const g = new THREE.Group(), w = new THREE.Mesh(wallG, steel), r = new THREE.Mesh(rimG, steel); w.position.y = -depth; w.scale.y = depth; g.add(w, r); return g
}
function initSpatula() {
  if (!bladeG) {
    const s = new THREE.Shape(); s.moveTo(-.2, 0); s.quadraticCurveTo(-.22, -.62, -.12, -.72); s.lineTo(.12, -.72); s.quadraticCurveTo(.22, -.62, .2, 0); s.quadraticCurveTo(.16, .16, .05, .24); s.lineTo(.05, .62); s.lineTo(-.05, .62); s.lineTo(-.05, .24); s.quadraticCurveTo(-.16, .16, -.2, 0)
    bladeG = new THREE.ExtrudeGeometry(s, { depth: .018, bevelEnabled: true, bevelSize: .008, bevelThickness: .006, bevelSegments: 2, curveSegments: 10 })
    handleG = new THREE.CapsuleGeometry(.085, 1.05, 6, 16); handleG.scale(1, 1, .7); handleG.translate(0, 1.18, .01)
  }
}
// geometry for the 12 counter pans, which are drawn together
export function hardware() { initHardware(); initSpatula(); return { wallG, rimG, bladeG, handleG, pinG } }
export function spatula() {
  initSpatula()
  const g = new THREE.Group(); g.add(new THREE.Mesh(bladeG, steel), new THREE.Mesh(handleG, whitePlastic)); return g
}
function wrap(ctx, text, max) { const w = text.split(' '), out = ['']; w.forEach(t => { const a = out[out.length - 1]; if (a && ctx.measureText(a + ' ' + t).width > max) out.push(t); else out[out.length - 1] = a ? a + ' ' + t : t }); return out }
export function label(name, pinned = true) {
  const k = pinned ? 1 : .5, c = document.createElement('canvas'); c.width = 768 * k; c.height = 256 * k
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = pinned ? 8 : 4
  initHardware()
  if (!cardG) { cardG = new THREE.BoxGeometry(1.32, .44, .02); const uv = cardG.attributes.uv; for (let i = 0; i < 24; i++) i >= 16 && i < 20 ? uv.setX(i, .012 + uv.getX(i) * .988) : uv.setXY(i, .004, .5); cardG.clearGroups() }
  const face = new THREE.MeshStandardMaterial({ map: t, roughness: .7, envMapIntensity: .7 })
  const g = new THREE.Group(), card = new THREE.Mesh(cardG, face); g.add(card)
  if (pinned) { const pin = new THREE.Mesh(pinG, steel); pin.position.set(-.5, -.3, -.03); g.add(pin) }
  g.userData.set = (nm) => {
    const x = c.getContext('2d'); x.setTransform(k, 0, 0, k, 0, 0); x.fillStyle = '#d06a12'; x.fillRect(0, 0, 768, 256)
    const r = rng(nm.length * .13 + .2); for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(${r() > .5 ? '255,220,170' : '90,30,0'},${r() * .05})`; x.fillRect(r() * 768, r() * 256, 40 + r() * 160, 1 + r() * 2) }
    x.fillStyle = '#a34a08'; x.fillRect(0, 0, 8, 256); x.fillStyle = '#fff6e8'; x.textAlign = 'center'; x.textBaseline = 'middle'; let s = 124, lines
    do { s -= 6; x.font = `400 ${s}px "Patrick Hand SC",cursive`; lines = wrap(x, nm.toUpperCase(), 690) } while ((lines.length > 2 || lines.some(l => x.measureText(l).width > 700) || lines.length * s * .95 > 236) && s > 40)
    lines.forEach((l, i) => { x.save(); x.translate(384, 134 + (i - (lines.length - 1) / 2) * s * .92); x.rotate(-.012); x.fillText(l, 0, 0); x.restore() }); t.needsUpdate = true
  }
  g.userData.set(name); return g
}
export function envMap(renderer, warm = 0) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 256)
  ;(warm ? [[0, '#fff3e2'], [.25, '#e6cdb2'], [.44, '#b08e72'], [.5, '#ff9a48'], [.53, '#6d5646'], [.75, '#8f7a69'], [1, '#54443a']] : [[0, '#fffaf2'], [.16, '#f4eee7'], [.3, '#cfc9c2'], [.42, '#98928c'], [.485, '#f4efe9'], [.52, '#77716b'], [.66, '#c9c3bd'], [.82, '#e39a78'], [1, '#d9764a']]).forEach(a => g.addColorStop(a[0], a[1])); x.fillStyle = g; x.fillRect(0, 0, 512, 256)
  ;[[40, 46, 'rgba(20,18,17,.42)'], [128, 34, 'rgba(255,255,255,.8)'], [205, 40, 'rgba(20,18,17,.4)'], [300, 30, 'rgba(255,255,255,.75)'], [372, 52, 'rgba(20,18,17,.45)'], [468, 26, 'rgba(255,255,255,.7)']].forEach(a => { x.fillStyle = a[2]; x.fillRect(a[0], 66, a[1], 130) })
  x.fillStyle = 'rgba(60,54,50,.4)'; x.fillRect(150, 0, 70, 66); x.fillRect(330, 0, 46, 66); x.fillStyle = 'rgba(255,255,255,.9)'; x.fillRect(236, 6, 70, 50); x.fillRect(20, 6, 90, 40)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Scene(); s.add(new THREE.Mesh(new THREE.SphereGeometry(20, 40, 24), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, toneMapped: false })))
  const p = new THREE.PMREMGenerator(renderer), r = p.fromScene(s, .012).texture; p.dispose(); return r
}
