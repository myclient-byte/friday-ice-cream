// One canvas behind the whole page. It reads where the sections are and draws what belongs there.
import * as THREE from 'three'
import { envMap, warmBake, resetBake } from './index.js'
import { Shop } from './shop.js'
import { Front } from './front.js'
import { MENU, PAST } from '../data.js'

const V = THREE.Vector3, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }
const path = (pts) => new THREE.CatmullRomCurve3(pts.map(p => new V(...p)), false, 'centripetal')
// street, gate, courtyard, glass door, hello, counter
const WALK = path([[-1.35, 1.95, 11.2], [-.5, 1.72, 7.2], [0, 1.6, 3.6], [.02, 1.6, 1.25], [0, 1.62, -.75], [-.05, 1.62, -1.55], [-.81, 1.46, -2.86]]), WLOOK = path([[-1.35, 1.78, 0], [-.3, 1.9, 0], [0, 1.75, -1], [-.02, 1.68, -3], [-.02, 1.72, -4.46], [-.04, 1.68, -4.46], [-.81, .98, -3.67]])
// let the browser paint and answer taps between the heavy steps
const rest = () => new Promise(r => globalThis.scheduler?.yield ? scheduler.yield().then(r) : setTimeout(r, 0))
const keyOf = f => JSON.stringify([f.name, f.shape, f.base, f.deep, f.ripple, f.rip, f.drizzle, f.fleck, f.flk, f.top, f.n, f.top2, f.n2])

export class Stage {
  static async create(canvas, opts) { const s = new Stage(canvas, opts); try { await s.build(opts) } catch (e) { s.destroy(); throw e } return s }
  constructor(canvas, { still = false } = {}) {
    this.canvas = canvas; this.still = still; const coarse = this.coarse = matchMedia('(pointer: coarse)').matches || innerWidth < 760; this.q = coarse || (navigator.hardwareConcurrency || 8) <= 4 ? 1 : 2
    const R = this.r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: __TEST__ })
    if (!R.capabilities.isWebGL2 || !(R.extensions.has('EXT_color_buffer_float') || R.extensions.has('EXT_color_buffer_half_float'))) { R.dispose(); throw new Error('This graphics chip cannot draw the 3D pans') }
    this.maxDpr = Math.min(devicePixelRatio || 1, coarse ? 1.75 : 2); this.dpr = this.maxDpr; R.setPixelRatio(this.dpr); R.toneMapping = THREE.NeutralToneMapping; R.toneMappingExposure = 1.02; R.autoClear = false; R.setClearColor('#120d1c', 1)
    this.cam = new THREE.PerspectiveCamera(34, 1, .05, 260); this.cam.layers.enable(1); this.pc = new THREE.PerspectiveCamera(30, 1, .1, 60)
    this.bg = new THREE.ShaderMaterial({
      transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
      uniforms: { R: { value: new THREE.Vector2(1, 1) }, B: { value: new THREE.Vector4(9e3, 9e3, 9e3, 9e3) }, uV: { value: 0 }, uL: { value: 0 }, uS: { value: 1 }, pA: { value: new THREE.Vector3() }, pB: { value: new THREE.Vector3() }, pT: { value: 1 } },
      vertexShader: 'varying vec2 u;void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `varying vec2 u;uniform vec2 R;uniform vec4 B;uniform float uV,uL,uS,pT;uniform vec3 pA,pB;
        float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
        void main(){vec2 p=vec2(u.x,1.-u.y)*R;float bow=uV*sin(u.x*3.14159);float y=p.y+bow;
          vec3 or=vec3(230.,93.,45.)/255.;vec3 c=or;float a=smoothstep(-.7,.7,y-B.x)*(1.-smoothstep(-.7,.7,y-B.w));
          // the shop wall with its line of orange light
          float d=(uL-p.y)/uS;float side=.5+.5*cos((u.x-.42)*2.2);
          vec3 w=mix(vec3(.80,.70,.61),vec3(.90,.82,.74),side)*mix(.93,1.03,smoothstep(0.,620.,uL*1./uS-d));
          float gl=exp(-max(d,0.)/52.)*.95+exp(-max(d,0.)/150.)*.42;vec3 up=mix(w,vec3(1.,.55,.14),clamp(gl,0.,1.)*.92);up=mix(up,vec3(1.,.84,.45),exp(-max(d,0.)/7.));
          vec3 lo=mix(vec3(.93,.87,.81),vec3(.80,.72,.65),smoothstep(0.,340.,-d));vec3 top=mix(vec3(1.,.90,.76),vec3(.95,.89,.83),smoothstep(0.,60.,-d));lo=mix(top,lo*.94,smoothstep(103.,105.,-d));lo+=.05*(smoothstep(102.,104.,-d)-smoothstep(106.,110.,-d));
          vec3 cw=mix(up,lo,smoothstep(.8,-.8,d));
          c=mix(c,cw,smoothstep(-.7,.7,y-B.y));
          float s=smoothstep(-.02,.02,pT*1.12-.06-u.x+.03*sin(u.y*7.+pT*5.));c=mix(c,mix(pA,pB,s),smoothstep(-.7,.7,y-B.z));
          c+=(h(p)-.5)/255.;gl_FragColor=vec4(c,a);}`,
    })
    this.bgs = new THREE.Scene(); const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.bg); q.frustumCulled = false; this.bgs.add(q); this.oc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
    this.p = { street: 0, counter: 0 }; this.mx = this.my = 0; this.drag = 0; this.lights = 1; this.intro = still ? 1 : 0; this.last = 0; this.lastY = 0; this.vel = 0; this.menu = MENU; this.els = {}; this.holds = {}; this.near = -1; this.avg = 1 / 60; this.seen = 0; this.level = 0; this.busy = 0; this.sway = 1; this.queue = []; this.first = true; this.rotT = 0
    this.setPast(0, true); this.resize = this.resize.bind(this); this.onOrient = () => { this.resize(); clearTimeout(this.rotT); this.rotT = setTimeout(this.resize, 160) }; this.loop = this.loop.bind(this); this.resize()
    this.pm = e => { if (!this.w || !this.h) return; this.mx = e.clientX / this.w * 2 - 1; this.my = e.clientY / this.h * 2 - 1; this.wake(900) }
  }
  async build({ menu = MENU, pan = MENU[0], cup, night = .5, onProgress = () => { } } = {}) {
    const R = this.r, step = async (n) => { onProgress(n); await rest(); if (this.dead) throw new Error('stopped') }
    const warm = this.warmEnv = envMap(R, 1), cool = this.coolEnv = envMap(R, 0); await step(.12)
    this.shop = new Shop(R, warm, this.q); let i = 0; for (const f of this.shop.steps) { f(); await step(.12 + ++i * .05) }
    this.shop.skyMat.uniforms.uN.value = night; await warmBake(R); await step(.5)
    this.menu = menu; for (let k = 0; this.shop.setPans(menu, 2); k += 2) await step(.5 + k * .02)
    this.front = new Front(R, cool, this.q); this.setPan(pan, true); await step(.8); if (cup) this.setCup(...cup); await step(.84)
    this.shop.update(0, true); await R.compileAsync(this.shop.scene, this.cam); await step(.92); await R.compileAsync(this.front.scene, this.pc); await R.compileAsync(this.bgs, this.oc); await step(.97)
    // draw the pan and cup once out of sight, so the first scroll to them has nothing left to upload
    this.front.pan.visible = this.front.cup.visible = true; R.render(this.front.scene, this.pc); this.frame(0, true); onProgress(1)
    addEventListener('resize', this.resize, { passive: true }); addEventListener('orientationchange', this.onOrient, { passive: true })
    if (typeof ResizeObserver === 'function') { this.ro = new ResizeObserver(this.resize); this.ro.observe(this.canvas) }
    if (!this.coarse) addEventListener('pointermove', this.pm, { passive: true })
    this.wake(4000); if (!__TEST__) this.raf = requestAnimationFrame(this.loop)
  }
  wake(ms = 1500) { this.busy = Math.max(this.busy, performance.now() + ms) }
  destroy() {
    this.dead = true; cancelAnimationFrame(this.raf); clearTimeout(this.rotT)
    this.ro?.disconnect(); removeEventListener('resize', this.resize); removeEventListener('orientationchange', this.onOrient); removeEventListener('pointermove', this.pm)
    this.front?.dispose(); this.shop?.dispose(); this.warmEnv?.dispose(); this.coolEnv?.dispose(); resetBake()
    this.bg?.dispose(); this.bgs?.children?.[0]?.geometry?.dispose()
    this.r.dispose()
  }
  resize() { const w = this.canvas.clientWidth || innerWidth, h = this.canvas.clientHeight || innerHeight; if (!w || !h) return; this.holds = {}; if (w === this.w && h === this.h) return; this.w = w; this.h = h; this.r.setSize(w, h, false); this.bg.uniforms.R.value.set(w, h); this.wake?.() }
  setMenu(m) { this.menu = m; this.shop.setPans(m); this.wake() }
  setPan(f, now) { this.front.m.set(keyOf(f), f, null, now); this.wake(2600) }
  setCup(a, b, size) { this.front.size = size; this.front.c.set(keyOf(a) + keyOf(b), a, b); this.wake(2600) }
  setLights(v) { this.lights = v; this.wake(2500) }
  // flavours to make ahead of time, while nobody is scrolling
  ahead(list) { this.queue = list.filter(f => !this.front.m.has(keyOf(f))) }
  setPast(i, now) { const c = PAST[i].bg, v = [1, 3, 5].map(k => parseInt(c.slice(k, k + 2), 16) / 255), u = this.bg.uniforms; u.pA.value.copy(u.pB.value); u.pB.value.set(...v); this.wake(2500); if (now || this.still) { u.pA.value.set(...v); u.pT.value = 1 } else u.pT.value = 0 }
  el(n) { const e = this.els[n]; return e && e.isConnected ? e : (this.els[n] = document.querySelector(`[data-gl="${n}"]`)) }
  rect(n) { const e = this.el(n); if (!e) return null; const r = e.getBoundingClientRect(); return r.bottom < -80 || r.top > this.h + 80 || !r.height ? null : r }
  prog(n) { const e = this.el(n); if (!e) return [0, 9e3, 9e3]; const r = e.getBoundingClientRect(); let hh = this.holds[n]; if (hh == null) { const hold = e.firstElementChild; hh = this.holds[n] = hold ? hold.offsetHeight : this.h } return [clamp(-r.top / Math.max(1, r.height - hh)), r.top, r.bottom] }
  hfit(v, h) { return clamp(Math.max(v, 2 * Math.atan(Math.tan(h * Math.PI / 360) / (this.w / this.h)) * 180 / Math.PI), 10, 82) }

  frame(dt, snap) {
    const R = this.r, w = this.w, h = this.h, u = this.bg.uniforms, still = this.still, owner = !!this.el('owner'), k = snap || still ? 1 : 1 - Math.exp(-dt * 7)
    const y = scrollY; this.vel += ((still ? 0 : clamp((y - this.lastY) / Math.max(dt, .008) * .012, -46, 46)) - this.vel) * (1 - Math.exp(-dt * 6)); this.lastY = y; u.uV.value = snap ? 0 : this.vel
    this.intro = Math.min(1, this.intro + dt / 1.9)
    const [s] = this.prog('street'), [c] = this.prog('counter'), [, m0] = this.prog('menu'), [, c0] = this.prog('cupS'), [, b0] = this.prog('past'), [, v0] = this.prog('visit')
    if (owner) u.B.value.set(-99, 9e3, 9e3, 9e3); else u.B.value.set(m0, c0, b0, v0)
    this.p.street += (s - this.p.street) * k; this.p.counter += (c - this.p.counter) * k; u.pT.value = Math.min(1, u.pT.value + dt / .9)
    this.front.update(dt, still, this.mx, this.my, this.drag, this.sway)
    R.clear()
    const showShop = this.showShop = !owner && (m0 > -60 || v0 < h + 60)
    if (showShop) {
      const cam = this.cam, S = this.shop, visit = v0 < h + 60 && m0 < 0; cam.clearViewOffset(); cam.aspect = w / h
      const p = this.p.street, q = this.p.counter; let pos, look
      if (visit) {
        const r = this.rect('shop') || { left: 0, top: 0, width: w, height: h }, f = Math.tan(17 * Math.PI / 180); pos = new V(1.7 + this.mx * .3, 1.95, 10.6); look = new V(.5, 2, 0)
        cam.fov = 2 * Math.atan(f * Math.max(h / r.height, (h / r.width) * .84)) * 180 / Math.PI; cam.setViewOffset(w, h, w / 2 - r.left - r.width / 2, h / 2 - r.top - r.height / 2, w, h); S.openGate(.0); S.openDoor(0); S.greet = 0
      } else {
        pos = WALK.getPoint(p); look = WLOOK.getPoint(p); const K = .5, inn = ss(.86, 1, p), back = ss(.45, .55, q), gx = (q < .5 ? q : 1 - q) * 6.48 * K; pos.x += gx; look.x += gx; pos.y += back * .2 * K; pos.z -= back * .3 * K; look.z -= back * .36 * K; pos.x += this.mx * (.35 * (1 - p) + .03); pos.y += -this.my * (.12 * (1 - p) + .015)
        const tall = clamp((h / w - .8) / .9), hi = ss(.5, .72, p) * (1 - inn); cam.fov = this.hfit(33 + 5 * hi + 15 * inn, 38 - tall * (8 + 9 * hi - 1 * inn) - 2 * inn); pos.y += tall * inn * .25; pos.z -= tall * inn * .17; look.z -= tall * inn * .05
        if (tall && inn < 1) { pos.x += 1.35 * (1 - ss(0, .3, p)) * tall; look.x += 1.35 * (1 - ss(0, .3, p)) * tall }
        if (tall) cam.setViewOffset(w, h, 0, h * tall * (.2 * clamp((h / w - 1.2) / .8) * (1 - hi) - .06 * inn + .02 * hi), w, h)
        S.openGate(ss(.06, .3, p)); const door = ss(.42, .62, p); S.openDoor(door); S.rail.visible = inn < .7
        // the hello: he waves once the glass door is open, and again if you leave and come back
        const near = door > .55 && inn < .22; if (near !== this.met) { this.met = near; this.hiT = 0; this.wake(6000) } if (near) this.hiT += dt; S.greet = near && (still || snap || this.hiT < 4.6 || this.hiAgain > 0) ? 1 : 0; if (this.hiAgain > 0) this.hiAgain -= dt
      }
      // a nearer cut-off only when things really are near: it keeps depth exact far away
      cam.near = visit || p < .26 ? .5 : .06
      cam.position.copy(pos); cam.lookAt(look); cam.updateProjectionMatrix()
      const want = visit ? this.lights : Math.max(this.lights, ss(.12, .5, p)); S.lights += (want - S.lights) * (snap ? 1 : 1 - Math.exp(-dt * 4)); S.power = this.intro; S.road.visible = visit || p < .4; S.update(dt, still)
      R.render(S.scene, cam)
      if (!visit && p > .94) { const gx = look.x / S.K, i = [0, 1, 2, 3, 4, 5].reduce((a, n) => Math.abs(S.slot(n).x - gx) < Math.abs(S.slot(a).x - gx) ? n : a, 0), n = i + (q > .5 ? 6 : 0); if (n !== this.near) { this.near = n; this.onNear?.(n) } }
    } else R.clearDepth()
    R.clearDepth(); if (owner || (m0 < h + 60 && v0 > -60)) R.render(this.bgs, this.oc)
    const draw = (r, obj, other, uw, uh, dir, ty) => {
      R.clearDepth(); const C = this.pc, ppu = Math.min(r.width / uw, r.height / uh), dist = dir.length(); obj.visible = true; other.visible = false
      C.aspect = w / h; C.fov = 2 * Math.atan(h / (2 * ppu * dist)) * 180 / Math.PI; C.position.copy(dir); C.position.y += ty; C.lookAt(0, ty, 0); C.setViewOffset(w, h, w / 2 - r.left - r.width / 2, h / 2 - r.top - r.height / 2, w, h); C.updateProjectionMatrix(); R.render(this.front.scene, C); return ppu
    }
    const F = this.front, cup = !owner && this.rect('cup'), pd = this.pd ||= new V(0, 5.3, 7.1), cd = this.cd ||= new V(0, 2.5, 8.4)
    if (cup) { // stand the cup on the ledge
      u.uS.value = clamp(cup.height / 560, .5, 1.4); const ppu = Math.min(cup.width / 3.1, cup.height / 3.75); u.uL.value = cup.top + cup.height / 2 + 1.62 * ppu * .96 - 26 * u.uS.value }
    ;['pan', 'panPast', 'owner'].forEach(n => { let r = this.rect(n); if (r && h > w && n !== 'owner') r = { left: r.left, width: r.width, top: r.top + 24, height: Math.max(40, r.height - 24) }; if (r) draw(r, F.pan, F.cup, 4.7, h > w || h < 720 ? 4.35 : 3.9, pd, -.05) })
    if (cup) { const l = u.uL.value; u.uL.value = l; draw(cup, F.cup, F.pan, 3.1, 3.75, cd, 1.62) }
  }
  loop(n) {
    this.raf = requestAnimationFrame(this.loop); if (document.hidden) { this.last = n; return }
    if (scrollY !== this.lastY) this.wake()
    const F = this.front, morph = F.m.t < 1 || F.c.t < 1, awake = morph || this.intro < 1 || n < this.busy
    if (!awake) {
      // nothing is happening: the street keeps its petals at half speed, everything else rests and saves battery
      if (!morph && this.queue.length && n > this.busy + 250) { const f = this.queue.shift(); F.m.make(keyOf(f), f, null); this.busy = n - 1; this.last = n; return }
      if (!this.showShop && this.sway < .02) { this.last = n; return }
      if (n - this.last < 31) return
    }
    const raw = (n - this.last) / 1000 || 0; this.last = n; const dt = Math.min(.05, raw)
    this.sway += ((awake ? 1 : 0) - this.sway) * (1 - Math.exp(-dt * 1.6)); this.frame(dt, this.first); this.first = false
    if (awake && raw < .25) this.pace(raw)
  }
  // if the device can't hold about 50 frames a second, lower the sharpness first, then the reflection
  pace(raw) {
    this.avg += (raw - this.avg) * .06; if (++this.seen < 45 || this.avg < 1 / 48) return
    this.seen = 0; this.avg = 1 / 60; const min = this.coarse ? 1 : Math.min(1, this.maxDpr)
    if (this.dpr > min + .02) { this.dpr = Math.max(min, this.dpr * .8); this.r.setPixelRatio(this.dpr); this.r.setSize(this.w, this.h, false) }
    else if (this.level === 0) { this.level = 1; this.shop.every = 3 }
    else if (this.level === 1) { this.level = 2; this.shop.every = 0; this.shop.road.material.uniforms.uM.value = 0 }
    else if (this.level === 2) { this.level = 3; this.dpr = Math.max(.7, this.dpr * .8); this.r.setPixelRatio(this.dpr); this.r.setSize(this.w, this.h, false) }
  }
  // the cup alone on a clear background, for the story picture
  cupShot(w, h) {
    const R = this.r, F = this.front, C = new THREE.PerspectiveCamera(30, w / h, .1, 60), col = R.getClearColor(new THREE.Color()).clone(), al = R.getClearAlpha(), out = document.createElement('canvas'); out.width = w; out.height = h
    F.pan.visible = false; F.cup.visible = true; const ry = F.cup.rotation.y; F.cup.rotation.y = 0; C.position.set(0, 4.05, 8.4); C.lookAt(0, 1.62, 0); C.fov = 2 * Math.atan(3.9 / 2 / 8.75) * 180 / Math.PI; C.updateProjectionMatrix()
    R.setPixelRatio(1); R.setSize(w, h, false); R.setClearColor(0, 0); R.clear(); R.render(F.scene, C); out.getContext('2d').drawImage(this.canvas, 0, 0)
    F.cup.rotation.y = ry; R.setClearColor(col, al); R.setPixelRatio(this.dpr); R.setSize(this.w, this.h, false); this.frame(0); return out
  }
  // tap the man and he says hi again
  tapMan(x, y) { if (!this.showShop) return false; const c = new THREE.Raycaster(); c.setFromCamera(new THREE.Vector2(x / this.w * 2 - 1, -(y / this.h) * 2 + 1), this.cam); if (!c.intersectObject(this.shop.man.hit, false).length) return false; this.hiAgain = 3.4; this.wake(5000); return true }
  pick(x, y) { const v = new THREE.Vector2(x / this.w * 2 - 1, -(y / this.h) * 2 + 1), c = new THREE.Raycaster(); c.layers.enableAll(); c.setFromCamera(v, this.cam); const hits = c.intersectObjects(this.shop.pans.map(p => p.mesh), false); return hits.length ? hits[0].object.userData.i : -1 }
}
