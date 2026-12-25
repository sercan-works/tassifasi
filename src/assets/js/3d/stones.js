// Doğal taş malzemeleri: her taş, nesne uzayında 3B gürültüyle boyanır (doku dosyası yok, dikiş izi yok).
import * as T from "/assets/vendor/three/three-0.188.0.min.js";

const KINDS = ["clear", "tiger", "black", "glitter", "labra", "moon", "flecks", "agate", "metal", "streaks", "bands", "rings", "jade", "jasper"];

// Fiziksel ayarlar: r pürüz, m metal, t ışık geçirgenliği (0–1), v damar gücü
const LOOK = {
  "ametist": { r: .1, t: .85, v: .75 }, "pembe-kuvars": { r: .16, t: .8, v: .45 }, "seffaf-kuvars": { r: .05, t: 1, v: .35 },
  "sitrin": { r: .08, t: .95, v: .4 }, "akuamarin": { r: .1, t: .9, v: .4 }, "karneol": { r: .12, t: .6, v: .6 },
  "kaplan-gozu": { r: .16, t: .05, v: 1 }, "siyah-turmalin": { r: .2, t: 0, v: .5 }, "obsidyen": { r: .04, t: 0, v: 0 },
  "aventurin": { r: .18, t: .25, v: .5 }, "labradorit": { r: .12, t: .05, v: 1 }, "ay-tasi": { r: .12, t: .6, v: .4 },
  "lapis-lazuli": { r: .24, t: 0, v: .8 }, "hematit": { r: .13, m: 1, t: 0, v: .2 }, "amazonit": { r: .22, t: .12, v: .8 },
  "florit": { r: .1, t: .75, v: 1 }, "malahit": { r: .2, t: 0, v: 1 }, "yesim": { r: .24, t: .45, v: .6 }, "kirmizi-jasp": { r: .26, t: 0, v: .9 },
};

const VERT_HEAD = `varying vec3 vObj; varying vec3 vFib;\n`;
const FRAG_HEAD = `
varying vec3 vObj; varying vec3 vFib;
uniform vec3 uBase, uLight, uDark, uAcc, uAcc2, uSun; uniform float uSeed, uTrans, uVein, uGlow; uniform int uKind;
float h31(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float vn(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ return .53*vn(p)+.27*vn(p*2.03+3.1)+.13*vn(p*4.1+7.7)+.07*vn(p*8.3+1.3); }
float ridge(vec3 p){ return 1.-abs(2.*fbm(p)-1.); }
float gRough; vec3 gGlow; float gMetal;
vec3 stoneColor(vec3 p){
  vec3 q=p+uSeed*vec3(13.7,7.3,3.9); gRough=0.; gGlow=vec3(0.); gMetal=0.;
  float n=fbm(q*1.6), f=fbm(q*4.);
  vec3 c=uBase;
  if(uKind==0){ // saydam kuvars ailesi: iç bulutlar ve ince çatlak tülleri
    c=mix(uDark,uBase,smoothstep(.2,.62,n)); c=mix(c,uLight,smoothstep(.5,.85,fbm(q*2.4+9.))*.6);
    float veil=smoothstep(.8,1.,ridge(q*1.25+4.))*smoothstep(.4,.7,vn(q*1.9+2.)); c=mix(c,uLight*1.05,veil*uVein*.45);
  } else if(uKind==1){ // kaplan gözü: kıvrımlı lif bantları
    float w=p.y*3.2+fbm(q*1.1)*2.4; float b=.5+.5*sin(w*3.4+uSeed*9.);
    c=mix(uDark,uBase,smoothstep(.12,.7,b)); c=mix(c,uAcc,smoothstep(.72,1.,b)*.6);
    c*=.86+.28*vn(vec3(q.x*2.,(p.y*3.+w)*9.,q.z*2.));
  } else if(uKind==2){
    float s=vn(vec3(q.x*14.,q.y*1.2,q.z*14.)); c=mix(uDark,uBase,s*.7*uVein); gRough=s*.12*uVein;
  } else if(uKind==3){ // aventurin: mika pulları
    c=mix(uDark,uBase,smoothstep(.2,.7,n)); c=mix(c,uLight,smoothstep(.55,.9,f)*.35);
    float g=h31(floor(q*19.)); c=mix(c,uAcc,step(.93,g)*.45); gRough=-step(.93,g)*.1;
  } else if(uKind==4){ // labradorit zemini; parıltı aşağıda ışığa göre eklenir
    c=mix(uDark,uBase,smoothstep(.3,.75,n)); float k=smoothstep(.9,1.,ridge(q*2.6)); c=mix(c,uDark*.5,k*.7);
  } else if(uKind==5){ c=mix(mix(uDark,uBase,.45),uLight,smoothstep(.25,.75,n)); c*=vec3(.9,.95,1.); }
  else if(uKind==6){ // lapis: kalsit bulutu, pirit benekleri
    c=mix(uDark,uBase,smoothstep(.25,.65,n)); c=mix(c,uLight,smoothstep(.93,1.,ridge(q*1.3+2.))*.5*uVein);
    float g=smoothstep(.76,.8,vn(q*9.))*smoothstep(.5,.62,vn(q*2.1+5.)); c=mix(c,uAcc,g); gMetal=g; 
  } else if(uKind==7){ // akik ailesi: yumuşak katmanlar
    float b=fbm(q*1.2)*5.; c=mix(uDark,uBase,smoothstep(.1,.75,.5+.5*sin(b*3.))); c=mix(c,uLight,smoothstep(.55,1.,.5+.5*sin(b*5.+1.))*.3);
  } else if(uKind==8){ c=mix(uBase,uLight,.12+.2*n); gMetal=1.; }
  else if(uKind==9){ // amazonit: beyaz çizgiler
    c=mix(uDark,uBase,smoothstep(.05,.5,n)); float s=smoothstep(.62,.86,vn(vec3(q.x*1.6+q.y*3.,q.y*7.+q.x*2.,q.z*1.6))); c=mix(c,uAcc,s*.65*uVein);
  } else if(uKind==10){ // florit: mor – yeşil – saydam bantlar
    float b=p.y*1.25+p.x*.35+fbm(q*1.2)*.7+uSeed*2.; float a=.5+.5*sin(b*5.);
    c=mix(uBase,uAcc,smoothstep(.35,.65,a)); c=mix(c,uLight,smoothstep(.86,1.,.5+.5*sin(b*10.+1.))*.7); c=mix(c,uDark,smoothstep(.8,1.,.5+.5*sin(b*5.+3.6))*.55);
  } else if(uKind==11){ // malahit: iç içe halkalar
    vec3 o=vec3(.75*sin(uSeed*40.),.5*cos(uSeed*23.),.75*cos(uSeed*40.));
    float r=min(length(p-o),length(p+o*1.1)+.13)+fbm(q*1.5)*.32; float a=.5+.5*sin(r*27.); float a2=.5+.5*sin(r*11.+1.);
    c=mix(uDark,uBase,smoothstep(.15,.7,a)); c=mix(c,uLight,smoothstep(.72,1.,a)*a2*.75);
  } else if(uKind==12){ c=mix(uBase,uLight,smoothstep(.3,.8,n)*.6); c=mix(c,uDark,smoothstep(.55,.85,f)*.35*uVein); }
  else { // kırmızı jasp: mat damarlar
    c=mix(uDark,uBase,smoothstep(.15,.6,n)); c=mix(c,uLight,smoothstep(.7,.95,f)*.35); c=mix(c,uDark*.45,smoothstep(.95,1.,ridge(q*1.9))*.85*uVein);
  }
  return c;
}
`;

let sharedSun = { value: new T.Vector3(.45, .8, .4).normalize() };
export const setSun = (v) => sharedSun.value.copy(v).normalize();

const lin = (hex) => new T.Color(hex);

/** Bir taş için malzeme. Aynı program paylaşılır; yalnız uniform'lar değişir. */
export function stoneMaterial(stone, { seed = 0, faceted = false, glow = 1 } = {}) {
  const look = LOOK[stone.slug] || { r: .2, t: .3, v: .5 }, p = stone.palette;
  const kind = Math.max(0, KINDS.indexOf(stone.kind));
  const mat = new T.MeshPhysicalMaterial({
    color: 0xffffff, roughness: look.r, metalness: 0, clearcoat: look.m ? .2 : .85, clearcoatRoughness: .06,
    ior: 1.54, flatShading: faceted, envMapIntensity: 1,
  });
  const u = {
    uBase: { value: lin(p.base) }, uLight: { value: lin(p.light) }, uDark: { value: lin(p.dark) },
    uAcc: { value: lin(p.accent || p.light) }, uAcc2: { value: lin(p.accent2 || p.light) },
    uSeed: { value: seed }, uTrans: { value: look.t }, uVein: { value: look.v }, uGlow: { value: glow }, uKind: { value: kind }, uSun: sharedSun,
  };
  mat.userData.u = u;
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = VERT_HEAD + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n vObj=position; vFib=normalize(normalMatrix*vec3(0.,1.,0.));");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\n" + FRAG_HEAD)
      .replace("#include <color_fragment>", "#include <color_fragment>\n diffuseColor.rgb=stoneColor(vObj);")
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\n roughnessFactor=clamp(roughnessFactor+gRough,.03,1.);")
      .replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\n metalnessFactor=max(metalnessFactor,gMetal);")
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        {
          vec3 V=normalize(vViewPosition), L=normalize((viewMatrix*vec4(uSun,0.)).xyz), H=normalize(L+V), F=normalize(vFib);
          float nv=clamp(dot(normal,V),0.,1.);
          vec3 body=diffuseColor.rgb;
          // Işık geçirgenliği: güneşin karşı kenarında toplanan parıltı ve kenar aydınlığı
          float back=pow(clamp(dot(normal,-L)*.5+.5,0.,1.),2.6);
          vec3 through=mix(body,uLight,.35)*(back*1.3+pow(1.-nv,2.5)*.22);
          totalEmissiveRadiance+=through*uTrans*uGlow;
          diffuseColor.rgb*=1.-.42*uTrans;
          if(uKind==1){ // kedi gözü bandı
            float s=dot(F,H)+(.5-fbm(vObj*1.3+uSeed*9.))*.5; float silk=exp(-s*s*22.);
            totalEmissiveRadiance+=uAcc*silk*.42*clamp(dot(normal,L)+.45,0.,1.);
          } else if(uKind==4){ // labradoresans
            vec3 pl=normalize(vObj*.0+vec3(.35,.5,.8)+(vec3(vn(vObj*1.4+uSeed*5.),vn(vObj*1.5+7.),vn(vObj*1.2+3.))-.5)*1.1);
            float a=pow(clamp(dot(normalize(normal+pl*.7),H),0.,1.),5.); float hue=fbm(vObj*2.+uSeed*3.)+nv*.35;
            vec3 fl=mix(uAcc,uAcc2,smoothstep(.62,.95,hue)); fl=mix(fl,vec3(.05,.3,.75),smoothstep(.6,.35,hue));
            totalEmissiveRadiance+=fl*a*1.05*smoothstep(.32,.6,vn(vObj*1.7+uSeed*11.));
          } else if(uKind==5){ // adularesans: içte gezinen mavi ışık
            float a=pow(clamp(dot(normalize(normal+V*.4),H),0.,1.),9.); float rimB=pow(clamp(dot(normal,normalize(-L+V*.9)),0.,1.),2.2); diffuseColor.rgb*=.72; totalEmissiveRadiance+=uAcc*(a*.35+rimB*.5);
          } else if(uKind==3){
            float g=h31(floor((vObj+uSeed*vec3(13.7,7.3,3.9))*19.)); totalEmissiveRadiance+=uAcc*step(.95,g)*pow(clamp(dot(normal,H),0.,1.),6.)*.8;
          }
        }`);
  };
  mat.customProgramCacheKey = () => "tas" + (faceted ? "-f" : "");
  return mat;
}

/* ───────── Geometriler (yarıçap 1, delik ekseni +Y) ───────── */
let smooth, facet, spacerG;
export function beadGeometry(faceted) {
  if (faceted) {
    if (!facet) {
      // Kesme boncuk: kaydırmalı halkalarla üçgen yüzler
      const seg = 9, rows = [-.86, -.5, 0, .5, .86], pos = [], ring = (i) => {
        const y = rows[i], r = Math.sqrt(1 - y * y) * 1.02;
        return Array.from({ length: seg }, (_, k) => { const a = ((k + (i % 2) / 2) / seg) * Math.PI * 2; return [Math.cos(a) * r, y, Math.sin(a) * r]; });
      };
      const R = rows.map((_, i) => ring(i)), tri = (a, b, c) => pos.push(...a, ...b, ...c);
      for (let i = 0; i < rows.length - 1; i++) for (let k = 0; k < seg; k++) {
        const n = (k + 1) % seg, A = R[i], B = R[i + 1];
        if (i % 2 === 0) { tri(A[k], B[k], A[n]); tri(A[n], B[k], B[n]); } else { tri(A[k], B[k], B[n]); tri(A[k], B[n], A[n]); }
      }
      for (let k = 0; k < seg; k++) { const n = (k + 1) % seg, l = R.length - 1; tri(R[l][k], [0, .99, 0], R[l][n]); tri(R[0][k], R[0][n], [0, -.99, 0]); }
      facet = new T.BufferGeometry(); facet.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); facet.computeVertexNormals();
    }
    return facet;
  }
  if (!smooth) {
    const h = .13, a0 = Math.asin(h + .035), pts = [new T.Vector2(h, -.7), new T.Vector2(h, -.955)];
    for (let i = 0; i <= 30; i++) { const a = a0 + (i / 30) * (Math.PI - 2 * a0); pts.push(new T.Vector2(Math.sin(a), -Math.cos(a))); }
    pts.push(new T.Vector2(h, .955), new T.Vector2(h, .7));
    smooth = new T.LatheGeometry(pts, 40);
  }
  return smooth;
}

/** Metal ara boncuk: yivli rondel. Yarıçap 1, kalınlık 1 (−.5 … .5). */
export function spacerGeometry() {
  if (!spacerG) {
    const pts = [[.2, -.5], [.72, -.5], [.8, -.36], [.94, -.3], [1, -.12], [1, .12], [.94, .3], [.8, .36], [.72, .5], [.2, .5]].map(([x, y]) => new T.Vector2(x, y));
    spacerG = new T.LatheGeometry(pts, 36);
    const p = spacerG.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z); if (r < .9) continue;
      const k = 1 - .07 * (0.5 + 0.5 * Math.cos(Math.atan2(z, x) * 18)); p.setX(i, x * k); p.setZ(i, z * k);
    }
    spacerG.computeVertexNormals();
  }
  return spacerG;
}

export const METALS = { bakir: "#C27A4A", altin: "#F6D08A", gumus: "#DADDE0" };
export const metalMaterial = (name = "bakir", rough = .24) => new T.MeshStandardMaterial({ color: METALS[name] || name, metalness: 1, roughness: rough });

/** Stüdyo ışığı: softbox panelleri olan küçük bir sahneden yansıma haritası. */
export function studioEnv(renderer, { night = false } = {}) {
  const s = new T.Scene(), geo = new T.PlaneGeometry(1, 1);
  s.background = new T.Color(night ? "#0d1f15" : "#8d8a80");
  const panel = (x, y, z, w, h, color, k) => {
    const m = new T.Mesh(geo, new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(k), side: T.DoubleSide }));
    m.position.set(x, y, z); m.scale.set(w, h, 1); m.lookAt(0, 0, 0); s.add(m);
  };
  panel(3, 6, 3, 4.2, 4.2, "#fffaf0", night ? 9 : 7);
  panel(-6, 2.5, 1.5, 1.6, 5.5, night ? "#bfe6cd" : "#ffffff", night ? 4 : 3.4);
  panel(5.5, 1, -4.5, 2.4, 4, "#ffd2a8", night ? 4.5 : 2.6);
  panel(0, -6, 0, 12, 12, night ? "#16331f" : "#cfc3ae", 1);
  panel(0, 1.5, 8, 7, .7, "#ffffff", night ? 1.4 : 1.8);
  if (night) panel(0, 4, 9, 16, 5, "#ffdcb4", .8);
  const pm = new T.PMREMGenerator(renderer), rt = pm.fromScene(s, .035, .1, 40);
  pm.dispose(); geo.dispose();
  return rt.texture;
}

export function makeRenderer(canvas, { alpha = true } = {}) {
  const r = new T.WebGLRenderer({ canvas, alpha, antialias: true, powerPreference: "high-performance" });
  r.toneMapping = T.NeutralToneMapping;
  r.toneMappingExposure = 1;
  return r;
}

/** Palet küçük görselleri: gerçek 3B boncuk, tek seferlik çizim. → { slug: dataURL } */
export function stoneThumbs(stones, size = 132) {
  const c = document.createElement("canvas"), r = makeRenderer(c), scene = new T.Scene(), cam = new T.PerspectiveCamera(24, 1, .1, 20);
  r.setSize(size, size, false); cam.position.set(0, 0, 5.4);
  scene.environment = studioEnv(r);
  const key = new T.DirectionalLight("#fff6e8", 2.2); key.position.copy(sharedSun.value).multiplyScalar(5); scene.add(key);
  const mesh = new T.Mesh(beadGeometry(false)); mesh.rotation.set(.5, .3, 1.05); scene.add(mesh);
  const out = {};
  for (const s of stones) { mesh.material = stoneMaterial(s, { seed: .37 }); r.render(scene, cam); out[s.slug] = c.toDataURL("image/png"); mesh.material.dispose(); }
  scene.environment.dispose(); r.dispose(); r.forceContextLoss();
  return out;
}

export { T };
