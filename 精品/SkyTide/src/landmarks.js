import * as THREE from 'three';

const tau = Math.PI * 2;
const ivory = 0xfff4cf, tile = 0xee5838, sea = 0x119f9b, glass = 0x215568;
const red = 0xe54036, ink = 0x213849, ochre = 0xffbc33, wood = 0x975032;
const materials = new Map();
const cube = new THREE.BoxGeometry();
const up = new THREE.Vector3(0, 1, 0);

function random(seed) {
  let n = Math.imul(seed | 0, 2654435761);
  return () => ((n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296);
}

function mesh(g, geometry, color, x = 0, y = 0, z = 0) {
  if (!materials.has(color)) materials.set(color, new THREE.MeshLambertMaterial({color, flatShading: true}));
  const m = new THREE.Mesh(geometry, materials.get(color));
  m.position.set(x, y, z);
  g.add(m);
  return m;
}

function box(g, color, x, y, z, w, h, d) {
  const m = mesh(g, cube, color, x, y, z);
  m.scale.set(w, h, d);
  return m;
}

function tube(g, color, bottom, top, r1, r2 = r1, sides = 12) {
  return mesh(g, new THREE.CylinderGeometry(r2, r1, top-bottom, sides), color, 0, (bottom+top)/2);
}

function strut(g, color, a, b, width) {
  const v = new THREE.Vector3().subVectors(new THREE.Vector3(...b), new THREE.Vector3(...a));
  const m = box(g, color, 0, 0, 0, width, v.length(), width);
  m.position.fromArray(a).addScaledVector(v, 0.5);
  m.quaternion.setFromUnitVectors(up, v.normalize());
  return m;
}

// Make closed surfaces or paper-thin fabric, preserving the normals after batching.
function panels(g, color, faces, fabric = false) {
  const p = [];
  for (const f of faces) {
    for (let j = 2; j < f.length; j++) {
      p.push(...f[0], ...f[j-1], ...f[j]);
      if (fabric) p.push(...f[0], ...f[j], ...f[j-1]);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  geo.computeVertexNormals();
  return mesh(g, geo, color);
}

function pennant(g, x, y, z, color, length) {
  panels(g, color, [[[x,y,z],[x+length,y-0.12*length,z+0.21*length],[x,y-0.45*length,z]]], true);
}

function cottage(roof, shutters, tall) {
  const g = new THREE.Group();
  const h = tall ? 5.9 : 3.4;
  box(g, ivory, 0, h/2-1, 0, 7, h+2, 5.8);
  for (const s of [-1,1]) {
    panels(g, ivory, [[[-3.5*s,h,s*2.9],[3.5*s,h,s*2.9],[0,h+1.73,s*2.9]]]);
    box(g, roof, s*1.9, h+0.83, 0, 4.35, 0.36, 6.58).rotation.z = -s*0.46;
    box(g, glass, s*2.16, 1.77, 2.94, 1.02, 1.19, 0.12);
    box(g, shutters, s*2.9, 1.77, 2.96, 0.41, 1.26, 0.12);
    for (const z of [-1.45,1.45]) box(g, glass, s*3.54, h-1.52, z, 0.12, 1.38, 1.14);
  }
  box(g, roof, 0, h+1.84, 0, 0.34, 0.3, 6.72);
  box(g, ivory, 1.86, h+1.36, -1.45, 0.87, 2.56, 0.84);
  box(g, roof, 1.86, h+2.63, -1.45, 1.04, 0.28, 0.98);
  box(g, shutters, 0, 0.96, 2.94, 1.38, 2.82, 0.2);
  box(g, roof, 0, 2.6, 3.36, 2.24, 0.16, 1.18).rotation.x = 0.2;
  if (tall) {
    for (const x of [-2,0,2]) box(g, glass, x, 4.48, 2.95, 1.23, 1.56, 0.16);
    box(g, shutters, 0, 3.56, 3.15, 5.92, 0.25, 0.68);
  }
  return g;
}

export function lighthouse() {
  const g = new THREE.Group();
  const house = cottage(tile, sea, false);
  house.position.set(6.54, 0, 0.45);
  g.add(house);
  tube(g, 0xb8a693, -2.6, 0.48, 5.17, 4.86, 16);
  tube(g, ivory, 0.48, 1.18, 4.62, 4.45, 16);
  for (let i = 0; i < 5; i++) {
    const r = 4.05-i*0.35;
    const y = 1.18+i*4.48;
    tube(g, i%2 ? red : ivory, y, y+4.48, r, r-0.35, 16);
    const a = i * Math.PI/2;
    box(g, glass, Math.sin(a)*(r-0.2), y+2.18, Math.cos(a)*(r-0.2), 0.85, 1.41, 0.25).rotation.y = a;
  }
  box(g, sea, 0, 1.94, 3.97, 1.79, 3.08, 0.34);
  tube(g, red, 23.58, 24.45, 2.39, 3.56, 16);
  tube(g, ink, 24.45, 24.86, 3.58, 3.58, 16);
  tube(g, ivory, 24.86, 25.51, 2.19);
  tube(g, 0xffde62, 25.51, 28.69, 1.88, 1.88, 8);
  for (let i = 0; i < 16; i++) {
    const a = i*tau/16;
    const x = Math.sin(a), z = Math.cos(a);
    box(g, ink, x*3.4, 25.4, z*3.4, 0.11, 1.13, 0.11);
    strut(g, ink, [x*3.4,25.96,z*3.4], [Math.sin(a+tau/16)*3.4,25.96,Math.cos(a+tau/16)*3.4], 0.13);
    if (!(i%2)) box(g, ink, x*1.89, 27.06, z*1.89, 0.21, 3.23, 0.21);
  }
  tube(g, ink, 28.69, 28.98, 2.54);
  tube(g, red, 28.98, 30.97, 2.67, 0.39);
  tube(g, ink, 30.97, 32.88, 0.13, 0.07, 6);
  pennant(g, 0, 32.8, 0, red, 2.18);
  return g;
}

export function village(seed = 0) {
  const g = new THREE.Group(), rng = random(seed);
  const sites = [[-12,-8],[0,-11],[11,-8],[-12,3],[11,3],[-6,12],[6,13]];
  for (const [x,z] of sites) {
    const h = cottage([tile,0xd34929,0xff7745][Math.floor(rng()*3)],rng() > 0.5 ? sea : 0x447199,rng() > 0.53);
    h.position.set(x, 0, z);
    h.rotation.y = (rng()-0.5)*0.73-x*0.032;
    h.scale.setScalar(0.87+rng()*0.24);
    g.add(h);
  }
  for (const s of [-1,1]) {
    const edge = t => [-7.5+15*t, 6.8-1.63*Math.sin(Math.PI*t), s*3.8+t*1.41];
    for (const t of [0,1]) {
      const [x,y,z] = edge(t);
      box(g, wood, x, 3, z, 0.19, y+1.5, 0.19);
    }
    for (let i = 0; i < 10; i++) {
      const a = edge(i/10), b = edge((i+1)/10), tip = edge((i+0.5)/10);
      strut(g, ink, a, b, 0.065);
      tip[1] -= 1.16;
      panels(g, [red,sea,ochre,ivory][i%4], [[a,b,tip]], true);
    }
  }
  return g;
}

export function palm(seed = 0) {
  const g = new THREE.Group(), rng = random(seed);
  const height = 5.5+rng()*2.9, lean = 0.55+rng()*1.73;
  let last;
  for (let i = 0; i <= 4; i++) {
    const t = i/4, ring = [];
    for (let j = 0; j < 6; j++) {
      const r = 0.44-0.23*t;
      ring.push([lean*t*t + Math.sin(j*tau/6)*r, (height+1)*t-1, Math.cos(j*tau/6)*r]);
    }
    if (last) panels(g, i%2 ? 0xab6533 : 0xd5934e, ring.map((p,j) => [last[j],last[(j+1)%6],ring[(j+1)%6],p]));
    last = ring;
  }
  for (let i = 0; i < 9; i++) {
    const a = i*2.4+rng()*0.35, x = Math.sin(a), z = Math.cos(a);
    const reach = (i<6 ? 3.7 : 2.5)+rng()*0.65;
    const lift = (i<6 ? 0.5 : 1.63)+rng()*0.51;
    const point = (t,y,w) => [lean+x*t*reach+z*w, height+y, z*t*reach-x*w];
    const root = point(0,-0.24,0), mid = point(0.45,lift,0), end = point(1,lift*1.8-2.9,0);
    const left = point(0.5,lift-0.43,-0.81), right = point(0.5,lift-0.43,0.81);
    panels(g, [0x53982b,0x6ab938,0x45a13d,0x3a9f42,0x7dc434,0x54ae34,0x96d343,0x7fcc39,0xb1d641][i],
      [[root,left,mid],[root,mid,right],[mid,left,end],[mid,end,right]], true);
  }
  g.rotation.y = rng()*tau;
  return g;
}

export function windmill() {
  const g = new THREE.Group();
  tube(g, 0xfce7b8, -2.5, 12.7, 4.42, 2.85, 16);
  tube(g, 0xb55135, 0.23, 0.75, 4.21, 4.18, 16);
  tube(g, wood, 12.7, 13.24, 3.21, 3.21, 16);
  tube(g, tile, 13.24, 16.46, 3.51, 0.49, 16);
  box(g, sea, 0, 1.34, 4.01, 1.85, 3.34, 0.35);
  for (let i=0; i<5; i++) {
    const a = i*tau/5;
    box(g, glass, Math.sin(a)*3.44, 6.83, Math.cos(a)*3.44, 1.05, 1.82, 0.32).rotation.y = a;
  }
  strut(g, wood, [0,11.36,2.82],[0,11.36,4.51],0.65);
  for (let i=0; i<4; i++) {
    const wing = new THREE.Group();
    wing.rotation.z = tau*i/4+0.51;
    wing.position.set(0,11.36,4.54);
    box(wing, wood, 0, 4.43, 0, 0.31, 8.87, 0.23);
    box(wing, wood, 1.69, 5.72, 0, 0.15, 6.11, 0.23);
    box(wing, 0xfff8db, 0.87, 5.72, 0, 1.57, 5.92, 0.1);
    for (let j=0; j<4; j++) box(wing, wood, 0.86, 2.69+j*2.01, 0, 2.03, 0.15, 0.2);
    g.add(wing);
  }
  mesh(g, new THREE.IcosahedronGeometry(0.78,0), tile, 0,11.36,4.76);
  return g;
}

export function boat(seed = 0) {
  const g = new THREE.Group(), rng = random(seed);
  const trim = [red,0x168dc1,0xff8a1d,sea][Math.floor(rng()*4)];
  const deck = [[0,1.24,5.23],[1.63,0.9,1.31],[1.71,0.85,-2.4],[1.39,0.85,-4.87],
                [-1.39,0.85,-4.87],[-1.71,0.85,-2.4],[-1.63,0.9,1.31]];
  panels(g, 0xe2a661, [deck]);
  let prev = deck;
  for (const [scale,drop,color] of [[0.99,0.17,trim],[0.89,0.78,ivory],[0.56,1.83,glass]]) {
    const next = deck.map(([x,y,z]) => [x*scale,y-drop,z*scale]);
    panels(g, color, prev.map((p,i) => [p,next[i],next[(i+1)%7],prev[(i+1)%7]]));
    prev = next;
  }
  box(g, glass, 0, 1.31, -0.6, 2.26, 0.99, 3.97);
  box(g, ivory, 0, 1.78, -0.6, 2.55, 0.28, 4.11);
  box(g, wood, 0, 5.93, 0.51, 0.18, 10.24, 0.18);
  box(g, wood, 0, 2.28, -1.91, 0.15, 0.17, 5.18);
  pennant(g, 0, 11, 0.51, trim, 1.34);
  for (const s of [-1,1]) {
    const height = s>0 ? 6.9 : 8.03;
    const p = (t,u) => [0.61*(1-t)*Math.sin(u*Math.PI),2.42+height*t,0.51+s*(0.11+(1-t)*4.16*u)];
    for (let i=0; i<5; i++) {
      const a = i/5, b = a+0.2, faces = [];
      for (let j=0; j<2; j++) {
        const u = j/2;
        const f = [p(a,u),p(a,u+0.5),p(b,u+0.5)];
        if (i<4) f.push(p(b,u));
        faces.push(f);
      }
      panels(g, i === 1 || i === 3 && s < 0 ? trim : 0xfff9dc, faces, true);
    }
  }
  return g;
}

export function balloon(seed = 0) {
  const g = new THREE.Group(), rng = random(seed);
  const [primary,accent] = [[0xf9443d,0xffaa26],[0x0a97ac,0xfcba21],[0xef772b,0xe22242],[0x0872a5,0x2bc1ad]][Math.floor(rng()*4)];
  box(g, wood, 0, 0.71, 0, 2.03, 1.42, 2.03);
  box(g, 0xd79242, 0, 1.38, 0, 2.21, 0.3, 2.21);
  for (const x of [-1,1]) for (const z of [-1,1]) strut(g, ink, [x,1.3,z],[x*1.59,5,z*1.59],0.113);
  tube(g, ink, 3.42, 4.07, 1.54, 1.91);
  const profile = [[1.91,4.07],[2.72,5.67],[4.52,8.11],[6.07,10.79],[6.65,12.61],
                   [6.82,14.19],[6.47,16.54],[5.61,18.73],[3.89,20.63],[1.69,21.69],[0,21.98]];
  for (let i=0; i<12; i++) {
    const point = (j,t) => {
      const [r,y] = profile[j], a = (i+t)*tau/12, bulge = t === 0.5 ? 1.038 : 0.977;
      return [Math.sin(a)*r*bulge,y,Math.cos(a)*r*bulge];
    };
    for (let j=0; j<profile.length-1; j++) {
      const faces = [];
      for (const u of [0,0.5]) {
        const f = [point(j,u),point(j,u+0.5),point(j+1,u+0.5)];
        if (j < profile.length-2) f.push(point(j+1,u));
        faces.push(f);
      }
      const color = j===0 || j===9 ? primary : (j===4 || j===5 ? accent : (i%2 ? ivory : primary));
      panels(g, color, faces);
    }
  }
  return g;
}
