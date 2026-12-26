// Gelato is made on the graphics card: shape + colour + sauce + topping in, a sculpted surface out.
import * as THREE from 'three'

export const W = 3.5, D = 2.5
const quadGeo = new THREE.PlaneGeometry(2, 2)
const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)

const LIB = /* glsl */`
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return vn(p)*.56+vn(p*2.13+7.1)*.28+vn(p*4.41+3.7)*.16;}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float smax(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return max(a,b)+h*h*k*.25;}
`
const HEIGHT = /* glsl */`
precision highp float;varying vec2 vUv;
uniform vec2 uDim;uniform float uDisc,uSeed;uniform int uShape;uniform vec2 uRip,uDrz;
${LIB}
// each shape gives a height, plus c/q: across and along the spatula stroke
float peaks(vec2 p,out float c,out float q){
  vec3 k[6];k[0]=vec3(-.95,.42,1.1);k[1]=vec3(.05,-.38,1.3);k[2]=vec3(1.,.34,1.08);k[3]=vec3(-.98,-.68,.84);k[4]=vec3(1.08,-.7,.86);k[5]=vec3(.02,.74,.86);
  float h=-.3,best=-9.;
  for(int i=0;i<6;i++){float fi=float(i);vec2 o=(vec2(hash(vec2(fi,uSeed)),hash(vec2(uSeed,fi+3.)))-.5)*.34;vec2 d=(p-k[i].xy-o)*vec2(1.,1.12);
    float r=length(d)/(i==1?1.12:.98),t=atan(d.y,d.x);
    float f=pow(abs(sin(t*4.5+r*2.6+fi*1.7)),.6);
    float v=k[i].z*.95*exp(-pow(r,1.3)*1.65)+(f-.6)*.2*min(1.,r*3.)*exp(-r*.6)-.12;
    if(v>best){best=v;c=t*1.5+r*.9+fi*3.;q=r*2.+fi;}
    h=smax(h,v,.09);}
  return h;}
float swirl(vec2 p,out float c,out float q){
  vec2 d=p*vec2(.8,1.08)+(vec2(fbm(p*.9+uSeed),fbm(p*.9+uSeed+9.))-.5)*.22;float r=length(d),t=atan(d.y,d.x);
  float s=fract(r*2.5-t/6.2831853);c=r*2.6-t/6.2831853*1.04;q=t*1.3;
  float lip=pow(max(0.,sin(s*3.14159)),.6);
  return 1.16*exp(-r*r*.95)+lip*.23*min(1.,r*4.+.25)-.26;}
float folds(vec2 p,out float c,out float q){
  float w=(fbm(p*vec2(1.05,.95)+uSeed*1.7)-.5)*.95;float u=p.x*.92+p.y*.38+w,v=-p.x*.38+p.y*.92;
  float s=fract(u*1.22+uSeed*.3);float a=smoothstep(0.,.68,s),b=1.-smoothstep(.6,1.,s);
  c=u*1.5;q=v*1.2;
  return pow(a*b,.8)*.6+.5*exp(-(p.x*p.x*.35+v*v*.6))+.045*sin(v*4.+u*3.)*a*b-.2;}
float ribbon(vec2 p,out float c,out float q){
  float z=p.y+.2*sin(p.x*1.5+uSeed*2.)+(fbm(p*1.1+uSeed)-.5)*.3;float row=floor(z*1.28+.5),s=fract(z*1.28+.5);
  float pro=pow(max(0.,sin(s*3.14159)),.55);float dir=mod(row,2.)<.5?1.:-1.;
  float pl=.5+.5*sin(p.x*6.2*dir+row*2.1+s*3.4+uSeed);
  c=z*2.;q=p.x*1.4+row*5.;
  return pro*(.42+.2*pl)+.42*exp(-(p.x*p.x*.28+p.y*p.y*.75))-.22;}
float mound(vec2 p,out float c,out float q){
  vec2 w=p+(vec2(fbm(p*.8+uSeed),fbm(p*.8+uSeed+5.))-.5)*1.3;vec2 a=rot(.6+uSeed)*w;
  float rg=1.-abs(vn(a*vec2(.75,1.7)+uSeed*3.)*2.-1.);float rg2=1.-abs(vn(a.yx*vec2(1.3,2.2)+uSeed)*2.-1.);
  c=a.y*2.2;q=a.x*1.4;
  return 1.05*exp(-(p.x*p.x*.42+p.y*p.y*.85))+rg*rg*.36+rg2*rg2*.13-.34;}
float shp(int s,vec2 p,out float c,out float q){
  if(s==0)return peaks(p,c,q);if(s==1)return swirl(p,c,q);if(s==2)return folds(p,c,q);if(s==3)return ribbon(p,c,q);return mound(p,c,q);}
void main(){
  vec2 p=(vUv-.5)*uDim;float c,q,h,side=0.,e;
  if(uDisc>.5){
    float r=length(p);side=smoothstep(-.035,.035,p.x+.13*sin(p.y*3.4+uSeed)+.05);
    float ca,qa,cb,qb;float a=folds(rot(.5)*p*1.25+2.,ca,qa),b=folds(rot(-.75)*p*1.25-3.,cb,qb);
    h=.92*sqrt(max(0.,1.-r*r*.8))+mix(a,b,side)*.52-.16-.1*exp(-pow((p.x+.13*sin(p.y*3.4+uSeed)+.05)*14.,2.));
    c=mix(ca,cb,step(.5,side));q=mix(qa,qb,step(.5,side));
    e=smoothstep(1.,.8,r);
  }else{
    h=shp(uShape,p,c,q);
    vec2 a=max(vec2(0.),abs(p)-uDim*.5+.4);float dd=.4-length(a)+max(0.,min(uDim.x*.5-.4-abs(p.x),uDim.y*.5-.4-abs(p.y)));
    e=smoothstep(0.,.46,dd);}
  float st=(vn(vec2(c*5.,q*.8))-.5)*.05+(vn(vec2(c*13.,q))-.5)*.014+(vn(vec2(c*34.,q*1.4))-.5)*.0035;
  h+=st+(fbm(p*6.)-.5)*.024+(vn(p*40.)-.5)*.0025;
  float ra=mix(uRip.x,uRip.y,step(.5,side)),da=mix(uDrz.x,uDrz.y,step(.5,side));
  float rn=fbm(vec2(c*1.5,q*.62)+uSeed*4.);float rip=smoothstep(.70-ra*.12,.735-ra*.12,rn)*step(.01,ra);
  h+=rip*.018;
  vec2 g=p+(vec2(vn(p*2.6),vn(p*2.6+8.))-.5)*.16;
  float w1=.013+.013*vn(p*5.+2.),w2=.012+.013*vn(p*5.+6.);
  float l1=abs(fract((g.x*.86+g.y*.55)*1.9)-.5)/1.9,l2=abs(fract((g.x*.8-g.y*.62)*1.7+.2)-.5)/1.7;
  float d1=smoothstep(w1+.007,w1-.004,l1),d2=smoothstep(w2+.007,w2-.004,l2);float drz=max(d1,d2)*step(.01,da);
  h+=drz*.024;
  h=h*e-(uDisc>.5?.02:.24)*(1.-e);
  gl_FragColor=vec4(h,drz,rip,side);}
`
const COLOR = /* glsl */`
precision highp float;varying vec2 vUv;uniform sampler2D tH;uniform vec2 uDim;uniform float uDisc,uSeed;
uniform vec3 uBase[2],uDeep[2],uRipC[2],uDrzC[2],uFlkC[2];uniform vec2 uFlk;
${LIB}
float H(vec2 p){vec2 u=p/uDim+.5;if(uDisc>.5){return length(p)>1.02?-.1:texture2D(tH,u).r;}
  if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)return .03;return texture2D(tH,u).r;}
void main(){
  vec2 p=(vUv-.5)*uDim;vec4 t=texture2D(tH,vUv);float h=t.r;int s=t.a>.5?1:0;
  float occ=0.;float j=hash(p*97.)*.6;
  for(int i=0;i<12;i++){float a=float(i)*.5236+j;vec2 d=vec2(cos(a),sin(a));float m=0.;
    for(int k=1;k<=6;k++){float l=.022*pow(1.9,float(k)-1.)*(.8+j);m=max(m,(H(p+d*l)-h)/l);}
    occ+=m/sqrt(1.+m*m);}
  float ao=pow(clamp(1.-occ/12.,0.,1.),.95);
  vec3 L=normalize(vec3(-.5,.74,.3));float sh=1.;
  for(int i=1;i<=30;i++){float l=float(i)*.045;float y=h+.012+L.y*l;sh=min(sh,.5+(y-H(p+L.xz*l))*4.5/(l*3.+.35));if(y>1.7)break;}
  sh=smoothstep(0.,1.,clamp(sh,0.,1.));
  float k=clamp(h*.5+.62+(fbm(p*2.2+uSeed)-.5)*.4,0.,1.)*mix(.7,1.,ao);
  vec3 c=mix(uDeep[s],uBase[s],smoothstep(.05,.8,k));
  vec2 cell=floor(p*44.);vec2 jj=vec2(hash(cell),hash(cell+7.));float fk=step(1.-(s==1?uFlk.y:uFlk.x)*.15,hash(cell+3.))*smoothstep(.36,.2,length(fract(p*44.)-.25-jj*.5));
  c=mix(c,uFlkC[s],fk*.85);
  c=mix(c,uRipC[s],t.b*.93);c=mix(c,uDrzC[s],t.g);
  gl_FragColor=vec4(sqrt(max(c,0.)),ao*mix(.64,1.,sh));}
`
const VERT = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}'
const PACK = 'precision highp float;varying vec2 vUv;uniform sampler2D tH;void main(){float v=clamp((texture2D(tH,vUv).r+1.)/3.,0.,.99999)*255.;gl_FragColor=vec4(floor(v)/255.,fract(v),0.,1.);}'

const mk = (frag, uniforms) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false, toneMapped: false })

let U, hMat, cMat, pMat, mesh, scene, decal, dScene, small, buf
const SW = 112, SH = 80
function init() {
  U = {
    uDim: { value: new THREE.Vector2(W, D) }, uDisc: { value: 0 }, uSeed: { value: 0 }, uShape: { value: 0 }, uRip: { value: new THREE.Vector2() }, uDrz: { value: new THREE.Vector2() }, tH: { value: null },
    uBase: { value: [new THREE.Color(), new THREE.Color()] }, uDeep: { value: [new THREE.Color(), new THREE.Color()] }, uRipC: { value: [new THREE.Color(), new THREE.Color()] },
    uDrzC: { value: [new THREE.Color(), new THREE.Color()] }, uFlkC: { value: [new THREE.Color(), new THREE.Color()] }, uFlk: { value: new THREE.Vector2() },
  }
  hMat = mk(HEIGHT, U); cMat = mk(COLOR, U); pMat = mk(PACK, U)
  hMat.blending = cMat.blending = pMat.blending = THREE.NoBlending
  mesh = new THREE.Mesh(quadGeo, hMat); mesh.frustumCulled = false; scene = new THREE.Scene(); scene.add(mesh)
  small = new THREE.WebGLRenderTarget(SW, SH, { depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); buf = new Uint8Array(SW * SH * 4)
  // soft contact shadow under each nut and berry, multiplied into the surface
  const dm = new THREE.ShaderMaterial({
    vertexShader: 'varying vec2 v;void main(){v=uv*2.-1.;vec4 p=instanceMatrix*vec4(position,1.);gl_Position=vec4(p.xy,0.,1.);}',
    fragmentShader: 'varying vec2 v;void main(){float r=length(v);gl_FragColor=vec4(0.,0.,0.,mix(.45,1.,smoothstep(.25,1.,r)));}',
    transparent: true, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.SrcAlphaFactor,
  })
  decal = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2), dm, 260); decal.frustumCulled = false; dScene = new THREE.Scene(); dScene.add(decal)
}
// compile ahead of time, in the background where the browser can
export async function warmBake(renderer) { if (!U) init(); for (const m of [hMat, cMat, pMat]) { mesh.material = m; await renderer.compileAsync(scene, cam) } await renderer.compileAsync(dScene, cam) }
export function resetBake() {
  if (!U) return
  small?.dispose(); hMat?.dispose(); cMat?.dispose(); pMat?.dispose()
  decal?.geometry?.dispose(); decal?.material?.dispose()
  U = hMat = cMat = pMat = mesh = scene = decal = dScene = small = buf = null
}
const seedOf = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 9973; return h / 997 }
export function rng(seed) { let s = Math.floor(seed * 1e5) % 2147483646 + 1; return () => (s = (s * 16807) % 2147483647) / 2147483647 }

const TOP = { nuts: .06, pista: .055, cherries: .115, raspberries: .13, blueberries: .11, crumbs: .07, brownie: .085, curls: .07, white: .07, peel: .1 }

// f, g: one flavour for a pan, two for a cup
export function bake(renderer, f, { size = 512, g = null, disc = false } = {}) {
  if (!U) init()
  const second = g || f, dimX = disc ? 2.08 : W, dimY = disc ? 2.08 : D, h = disc ? size : Math.round(size * D / W)
  const seed = seedOf(f.name + (g ? g.name : ''))
  U.uDim.value.set(dimX, dimY); U.uDisc.value = disc ? 1 : 0; U.uSeed.value = seed; U.uShape.value = f.shape
  ;[f, second].forEach((x, i) => {
    U.uBase.value[i].set(x.base); U.uDeep.value[i].set(x.deep); U.uRipC.value[i].set(x.ripple || '#000'); U.uDrzC.value[i].set(x.drizzle || '#000'); U.uFlkC.value[i].set(x.fleck || '#000')
  })
  U.uRip.value.set(f.ripple ? f.rip || .7 : 0, second.ripple ? second.rip || .7 : 0); U.uDrz.value.set(f.drizzle ? 1 : 0, second.drizzle ? 1 : 0); U.uFlk.value.set(f.flk || 0, second.flk || 0)
  const height = new THREE.WebGLRenderTarget(size, h, { type: THREE.HalfFloatType, depthBuffer: false })
  const color = new THREE.WebGLRenderTarget(size, h, { depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); color.texture.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy())
  const old = renderer.getRenderTarget(), ac = renderer.autoClear; renderer.autoClear = false
  const pass = (m, rt) => { mesh.material = m; renderer.setRenderTarget(rt); renderer.render(scene, cam) }
  U.tH.value = null; pass(hMat, height); U.tH.value = height.texture; pass(pMat, small)
  renderer.readRenderTargetPixels(small, 0, 0, SW, SH, buf)
  const low = new Float32Array(SW * SH); for (let i = 0; i < low.length; i++) low[i] = (buf[i * 4] + buf[i * 4 + 1] / 255) / 255 * 3 - 1
  const at = (x, z) => {
    const u = Math.min(SW - 1.001, Math.max(0, (x / dimX + .5) * SW - .5)), v = Math.min(SH - 1.001, Math.max(0, (z / dimY + .5) * SH - .5)), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * SW + i
    return (low[k] * (1 - a) + low[k + 1] * a) * (1 - b) + (low[k + SW] * (1 - a) + low[k + SW + 1] * a) * b
  }
  // place the toppings
  const r = rng(seed + .37), bits = []
  const add = (kind, count, side) => {
    if (!kind || !count) return
    const R = TOP[kind], big = R > .1, mine = []
    if (disc) count = Math.min(big ? 3 : 16, Math.ceil(count * .3))
    for (let tries = 0; mine.length < count && tries < count * 14; tries++) {
      let x, z
      if (disc) { const a = r() * 6.283, d = Math.sqrt(r()) * .68; x = Math.cos(a) * d; z = Math.sin(a) * d; if (side !== null && (side ? x < .12 : x > -.12)) continue }
      else { x = (r() + r() - 1) * (W / 2 - .3) * 1.15; z = (r() + r() - 1) * (D / 2 - .28) * 1.15; if (Math.abs(x) > W / 2 - .28 || Math.abs(z) > D / 2 - .26) continue }
      const min = big ? R * 2.1 : R * .9
      if (bits.some(b => Math.hypot(b.x - x, b.z - z) < (min + b.R) * .8)) continue
      const e = .05, s = big ? 1 : .6 + r() * .7
      const b = { kind, x, z, y: at(x, z), nx: at(x - e, z) - at(x + e, z), nz: at(x, z - e) - at(x, z + e), ny: 2 * e, s, R, a: r() * 6.283, b: r(), c: r() }
      mine.push(b); bits.push(b)
    }
  }
  const s0 = disc && g ? 0 : null
  add(f.top, f.n || 40, s0); add(f.top2, f.n2, s0)
  if (disc && g) { add(g.top, g.n || 40, 1); add(g.top2, g.n2, 1) }
  U.tH.value = height.texture; pass(cMat, color)
  if (bits.length) {
    const m = new THREE.Matrix4(); const n = Math.min(260, bits.length)
    for (let i = 0; i < n; i++) { const b = bits[i], q = b.R * b.s * 1.9; m.makeScale(q / dimX * 2, q / dimY * 2, 1); m.setPosition((b.x + .025) / dimX * 2, (b.z - .015) / dimY * 2, 0); decal.setMatrixAt(i, m) }
    decal.count = n; decal.instanceMatrix.needsUpdate = true; renderer.setRenderTarget(color); renderer.render(dScene, cam)
  }
  renderer.setRenderTarget(old); renderer.autoClear = ac
  return { height: height.texture, color: color.texture, bits, at, dispose() { height.dispose(); color.dispose() } }
}
