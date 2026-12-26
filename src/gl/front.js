// What sits in front of the page colour: the big pan and the cup.
import * as THREE from 'three'
import { logo } from './brand.js'
import { panHardware, spatula, label, toppings, gelatoGeometry, gelatoMaterial, bake } from './index.js'

const ez = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const drop = x => { const c = clamp(x); return 1 - Math.pow(1 - c, 3) - Math.sin(c * Math.PI * 2) * .06 * (1 - c) }

function shadow(w, d, r, a) {
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false, uniforms: { a: { value: a }, s: { value: new THREE.Vector3(w, d, r) }, c: { value: new THREE.Color('#5a1600') } },
    vertexShader: 'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec2 p;uniform vec3 s,c;uniform float a;void main(){vec2 q=abs(p)-s.xy*.5+s.z;float d=length(max(q,0.))+min(max(q.x,q.y),0.)-s.z;float k=1.-smoothstep(-.35,1.05,d);gl_FragColor=vec4(pow(c,vec3(1./2.2)),k*k*a);}' })
  const p = new THREE.Mesh(new THREE.PlaneGeometry(w + 4, d + 4), m); p.rotation.x = -Math.PI / 2; return p
}

class Morph { // shared by pan and cup: melt, change, rise
  constructor(renderer, disc, seg, size, max) { this.r = renderer; this.disc = disc; this.size = size; this.mat = gelatoMaterial(disc); this.u = this.mat.userData.u; this.mesh = new THREE.Mesh(gelatoGeometry(seg[0], seg[1], disc), this.mat); this.mesh.frustumCulled = false; this.g = new THREE.Group(); this.g.add(this.mesh); this.t = 1; this.dur = 1.35; this.kept = new Map(); this.max = max }
  // baked pans are kept and reused; the oldest is dropped when there are too many
  make(key, f, g) {
    let s = this.kept.get(key); if (s) { this.kept.delete(key); this.kept.set(key, s); return s }
    s = bake(this.r, f, { size: this.size, g, disc: this.disc }); s.tops = toppings(s); this.kept.set(key, s)
    for (const [k, v] of this.kept) { if (this.kept.size <= this.max) break; if (v !== this.A && v !== this.B && v !== s) { this.kept.delete(k); v.tops.userData.free(); v.dispose() } }
    return s
  }
  has(key) { return this.kept.has(key) }
  dispose() {
    for (const v of this.kept.values()) { v.tops?.userData?.free?.(); v.dispose?.() }
    this.kept.clear(); this.mesh?.geometry?.dispose(); this.mat?.dispose()
  }
  put(s) { const u = this.u; if (this.A) this.off(this.A); if (this.B) this.off(this.B); this.A = this.B = s; u.hA.value = u.hB.value = s.height; u.cA.value = u.cB.value = s.color; u.uT.value = 1; this.t = 1; this.on(s) }
  on(s) { s.tops.position.y = 0; s.tops.scale.y = 1; s.tops.visible = true; this.g.add(s.tops) }
  off(s) { this.g.remove(s.tops) }
  set(key, f, g, now) {
    if (key === this.key) { this.next = null; return }
    if (!this.A || now) { this.key = key; this.next = null; this.put(this.make(key, f, g)); this.changed?.(f, true); return }
    if (this.t < 1) { this.next = [key, f, g]; return }
    this.key = key; this.next = null; const s = this.make(key, f, g); this.B = s; this.u.hB.value = s.height; this.u.cB.value = s.color; this.t = 0; this.u.uT.value = 0; this.on(s); s.tops.visible = false; this.f = f; this.said = false
  }
  step(dt) {
    if (this.t >= 1) return
    this.t = Math.min(1, this.t + dt / (this.next ? this.dur * .6 : this.dur)); const t = this.t; this.u.uT.value = t
    const sink = ez(clamp(t / .34)); this.A.tops.position.y = -.32 * sink; this.A.tops.scale.y = Math.max(.02, 1 - sink); this.A.tops.visible = t < .34
    this.B.tops.visible = t > .62; this.B.tops.position.y = (1 - drop((t - .62) / .38)) * 2.1
    if (t > .45 && !this.said) { this.said = true; this.changed?.(this.f) }
    if (t >= 1) { if (this.A !== this.B) this.off(this.A); this.A = this.B; this.u.hA.value = this.A.height; this.u.cA.value = this.A.color; this.A.tops.position.y = 0; if (this.next) { const n = this.next; this.next = null; this.set(...n) } }
  }
}

export class Front {
  constructor(renderer, env, quality) {
    const S = this.scene = new THREE.Scene(); S.environment = env; S.environmentIntensity = .95; const k = new THREE.DirectionalLight('#fff3e4', 2.5); k.position.set(-3.2, 5.2, 1.9); S.add(k)
    const hi = quality > 1
    this.pan = new THREE.Group(); S.add(this.pan); const mid = !hi && Math.min(innerWidth, innerHeight) >= 700; this.m = new Morph(renderer, false, hi ? [250, 180] : mid ? [190, 136] : [150, 108], hi ? 896 : mid ? 768 : 576, hi ? 14 : 8); this.pan.add(this.m.g, panHardware())
    this.lab = label('Friday'); this.lab.position.set(-.68, .4, 1.3); this.pan.add(this.lab); this.sp = spatula(); this.pan.add(this.sp)
    this.ps = shadow(3.9, 2.9, .5, .55); this.ps.position.set(.22, -1.01, .1); this.pan.add(this.ps)
    this.m.changed = f => this.lab.userData.set(f.name)

    this.cup = new THREE.Group(); S.add(this.cup); this.body = new THREE.Group(); this.cup.add(this.body)
    this.c = new Morph(renderer, true, hi ? [150, 80] : [96, 50], hi ? 640 : 448, 3); this.c.dur = 1.05
    const pr = [[.715, 0], [.81, .44], [.905, .88], [1.0, 1.32]].map(p => new THREE.Vector2(...p)), lg = new THREE.LatheGeometry(pr, 72)
    const cw = hi ? 2048 : 1024, ch = hi ? 512 : 256, cv = document.createElement('canvas'); cv.width = cw; cv.height = ch; const x = cv.getContext('2d'); x.fillStyle = '#faf6f0'; x.fillRect(0, 0, cw, ch); [cw * .25, cw * .75].forEach(a => { x.save(); x.translate(a, ch * 268 / 512); x.scale(.9, 1); logo(x, 0, 0, ch * 356 / 512); x.restore() })
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = Math.min(hi ? 8 : 4, renderer.capabilities.getMaxAnisotropy()); tx.wrapS = THREE.RepeatWrapping
    const paper = new THREE.MeshPhysicalMaterial({ map: tx, roughness: .6, clearcoat: .1, envMapIntensity: 1.15, emissive: '#ffffff', emissiveMap: tx, emissiveIntensity: .1, side: THREE.DoubleSide }), wall = new THREE.Mesh(lg, paper); wall.rotation.y = -Math.PI / 2 - .12
    const rim = new THREE.Mesh(new THREE.TorusGeometry(1.0, .034, 12, 90), new THREE.MeshPhysicalMaterial({ color: '#fbf8f3', roughness: .5 })); rim.rotation.x = Math.PI / 2; rim.position.y = 1.32
    this.c.g.position.y = 1.2; this.c.g.scale.setScalar(.925)
    const ss = new THREE.Shape(); ss.moveTo(-.1, -.5); ss.quadraticCurveTo(-.17, -.1, -.13, .05); ss.quadraticCurveTo(-.05, .2, -.05, .4); ss.lineTo(-.075, 1.35); ss.quadraticCurveTo(0, 1.45, .075, 1.35); ss.lineTo(.05, .4); ss.quadraticCurveTo(.05, .2, .13, .05); ss.quadraticCurveTo(.17, -.1, .1, -.5)
    this.spoon = new THREE.Mesh(new THREE.ExtrudeGeometry(ss, { depth: .025, bevelEnabled: true, bevelSize: .012, bevelThickness: .012, bevelSegments: 3 }), new THREE.MeshPhysicalMaterial({ color: '#e0b98a', roughness: .62 })); this.spoon.position.set(.52, 2.05, -.28); this.spoon.rotation.set(-.32, -.35, -.42)
    this.body.add(wall, rim, this.c.g, this.spoon); this.cs = shadow(1.3, 1.1, .5, .5); this.cs.material.uniforms.c.value.set('#4a2008'); this.cs.position.set(.3, .005, .1); this.cup.add(this.cs)
    this.cupTex = tx
    this.size = 1; this.sz = 1; this.ry = 0; this.cry = 0; this.time = 0
  }
  dispose() {
    this.m?.dispose(); this.c?.dispose(); this.cupTex?.dispose()
    this.lab?.children?.[0]?.material?.map?.dispose()
    this.ps?.geometry?.dispose(); this.ps?.material?.dispose()
    this.cs?.geometry?.dispose(); this.cs?.material?.dispose()
  }
  update(dt, still, px, py, drag, sway = 1) {
    this.time += dt; this.m.step(still ? 9 : dt); this.c.step(still ? 9 : dt)
    const k = 1 - Math.exp(-dt * 5), idle = still ? 0 : Math.sin(this.time * .5) * .05 * sway
    this.ry += (-.3 + px * .16 + drag + idle - this.ry) * k; this.pan.rotation.set((py * .05), this.ry, 0)
    this.cry += (px * .3 + drag * 1.5 + idle - this.cry) * k; this.cup.rotation.y = this.cry
    const t = this.m.t, w = t < 1 ? clamp(t / .78) : 1, a = Math.sin(clamp(t) * Math.PI), rest = 1 - (t < 1 ? Math.min(1, Math.sin(clamp(t * 1.02) * Math.PI) * 2.2) : 0)
    // the spatula lifts, sweeps across with the change, then rests in the corner
    const sx = -1.35 + 2.7 * ez(w), R = rest, L = 1 - rest
    this.sp.position.set(1.32 * R + sx * L, .8 * R + 1.02 * L, -.42 * R + Math.sin(w * 19) * .55 * L); this.sp.rotation.set(-.3 * R - .15 * L, -.45 * R + .9 * L, -.42 * R - .62 * L)
    this.lab.rotation.set(-.3 - (t < 1 ? Math.sin(clamp((t - .15) / .6) * Math.PI) * 1.45 : 0), .1, .06)
    this.sz += (this.size - this.sz) * (1 - Math.exp(-dt * 7)); const s = [.82, .95, 1.08], hS = [.78, .98, 1.22], i = clamp(this.sz, 0, 2), f = Math.floor(Math.min(1.999, i)), q = i - f, m = arr => arr[f] + (arr[f + 1] - arr[f]) * q
    this.body.scale.setScalar(still ? s[this.size] : m(s)); this.c.g.scale.set(.925, .95 * m(hS), .925); this.cs.scale.setScalar(m(s))
  }
}
