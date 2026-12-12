import * as THREE from 'three';

const red = 0xf53b1e, scarlet = 0xc82817, orange = 0xff6426;
const ivory = 0xfff2ce, navy = 0x193349, metal = 0x627f8b, yellow = 0xffb728;
const tau = Math.PI * 2;
const ring = (count, point) => Array.from({length: count}, (_, i) => point(i * tau / count));

// Bake the paint and small fittings into one geometry per moving part.
function part() {
  const positions = [], colors = [], tint = new THREE.Color();
  function tri(a, b, c, color) {
    positions.push(...a, ...b, ...c);
    tint.setHex(color);
    for (let i = 0; i < 3; i++) colors.push(tint.r, tint.g, tint.b);
  }
  function cap(points, color) {
    for (let i = 2; i < points.length; i++) tri(points[0], points[i-1], points[i], color);
  }
  function loft(rows, paint, ends = navy) {
    for (let i = 1; i < rows.length; i++) {
      const a = rows[i-1], b = rows[i];
      for (let j = 0; j < a.length; j++) {
        const k = (j + 1) % a.length;
        const color = typeof paint === 'function' ? paint(i-1, j) : paint;
        tri(a[j], a[k], b[k], color);
        tri(a[j], b[k], b[j], color);
      }
    }
    cap([...rows[0]].reverse(), ends);
    cap(rows[rows.length-1], ends);
  }
  function rod(from, to, radius, color, sides = 6) {
    const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to);
    const rot = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 0, 1), b.clone().sub(a).normalize());
    loft([a,b].map(p => ring(sides, t => new THREE.Vector3(
      Math.cos(t) * radius, Math.sin(t) * radius, 0
    ).applyQuaternion(rot).add(p).toArray())), color, color);
  }
  function mesh(material) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    const obj = new THREE.Mesh(geo, material);
    obj.castShadow = true;
    return obj;
  }
  return {tri, loft, rod, mesh};
}

// Coordinates are in metres. Nose points down -Z, waterline just above -1.60.
export function createPlane() {
  const group = new THREE.Group();
  const body = part(), lights = part(), prop = part(), elevator = part();
  const paint = new THREE.MeshStandardMaterial({vertexColors: true, roughness: .56, metalness: .07});
  const ailerons = [];
  const hull = stations => stations.map(([z, y, w, h]) =>
    ring(16, t => [w * Math.cos(t), y + h * Math.sin(t), z]));

  body.loft(hull([
    [-2.06, .04, .65, .6], [-1.32, 0, .71, .62], [.18, 0, .73, .62],
    [.84, .04, .64, .54], [2.82, .23, .24, .26], [3.69, .3, .085, .115]
  ]), (_, j) => [ivory, red, red, red, red, red, red, ivory,
    navy, ivory, ivory, ivory, ivory, ivory, ivory, navy][j], scarlet);
  body.loft(hull([
    [-2.97, .05, .49, .49], [-2.86, .05, .665, .665], [-2.65, .05, .695, .695],
    [-2.29, .05, .695, .695], [-2.20, .05, .68, .68], [-2.14, .05, .68, .68],
    [-2.08, .05, .65, .65], [-1.96, .05, .65, .65]
  ]), i => [navy, orange, red, ivory, navy, metal, scarlet][i], navy);

  // Wraparound windows with raked windshield and skylight reflections.
  const windows = [
    [.27, .72, -1.79, .9], [.35, .71, -1.74, .85],
    [.75, .615, -1.34, .49], [.84, .58, -1.24, .4], [.985, .55, -1.21, .36]
  ].map(([y,w,f,b]) => [[w,y,f+.21],[w-.18,y,f],[0,y,f-.05],[-w+.18,y,f],
    [-w,y,f+.21],[-w,y,b-.16],[-w+.21,y,b],[0,y,b+.04],[w-.21,y,b],[w,y,b-.16]]);
  body.loft(windows, (i,j) => i === 0 || i === 3 ? red :
    (i === 2 ? 0x5dbaca : [0x205166,0x35778c,0x286478,0x1f5068,0x123449,
      0x245870,0x143d57,0x194866,0x20516a,0x173b50][j]), red);
  for (const j of [0,2,4,5,6,7,8,9]) body.rod(windows[0][j], windows[3][j], .035, ivory);

  const wingY = x => .95 + x * .026;
  const stations = [0, 1.65, 3.42, 4.01, 4.16, 4.33, 4.96, 5.19, 5.38, 5.47];
  const stripe = x => (x >= 3.42 && x < 4.01 || x >= 4.16 && x < 4.33) ? ivory : red;
  for (const s of [-1,1]) {
    const x = s * 1.08;
    // Stepped float hull, with a separate dark keel and red nose cap.
    const floatStations = [
      [-2.78,-1.06,.045,.045],[-2.52,-1.155,.225,.185],[-2.11,-1.27,.29,.29],
      [-1.94,-1.28,.29,.3],[-1.75,-1.28,.29,.31],[.13,-1.29,.285,.31],
      [.145,-1.245,.285,.265],[1.68,-1.22,.216,.175],[2.1,-1.2,.123,.1]
    ];
    body.loft(floatStations.map(([z,y,w,h]) => [[1,0],[.86,.7],[.56,1],[-.56,1],
      [-.86,.7],[-1,0],[-.93,-.35],[0,-1],[.93,-.35]].map(([a,b]) =>
      [x+a*w, y+b*h, z])), (i,j) => j === 5 || j === 8 ? navy : j > 5 ? metal :
      i < 2 || i === 3 || i === 7 ? red : ivory, scarlet);
    for (const z of [-1.15,.6]) {
      body.rod([x,-1.07,z],[s*.47,-.26,z-.12],.071,navy);
      body.rod([x,-1.07,z],[0,-.46,z],.028,metal);
    }
    body.rod([x,-1.04,-1.15],[s*.52,-.25,.32],.034,ivory);
    body.rod([x,-1.11,1.86],[x,-1.52,2.15],.035,navy);
    body.rod([s*.68,.295,-.45],[s*.601,.9,-.46],.039,ivory);
    body.rod([s*.62,-.25,-.83],[s*3.26,1,-1.24],.055,ivory);
    body.rod([s*.62,-.25,-.83],[s*3.26,1,-.03],.045,ivory);
    body.rod([s*.61,-.25,-.83],[s*.96,-.09,-.88],.079,scarlet);

    // Spanwise airfoil sections. Ailerons pivot at z=.08.
    const side = xs => s === 1 ? xs : [...xs].reverse();
    const sections = side(stations);
    body.loft(sections.map(d => {
      const edge = Math.max(0, d - 4.96) / .51;
      const f = -1.81 + .056 * d + .39 * edge * edge;
      const m = 1 - .47 * edge;
      return [[f,0],[f+.08,.077],[f+.34,.127],[-.53,.132],[-.18,.093],
        [.065,.039],[.065,-.051],[f+.22,-.084],[f+.03,-.045]]
        .map(([z,h]) => [s*d, wingY(d)+h*m, z]);
    }), (i,j) => {
      const color = stripe(Math.min(sections[i], sections[i+1]));
      return color === ivory ? ivory : j < 2 ? orange : j === 5 || j === 6 ? scarlet : red;
    }, scarlet);
    const trailing = (target, ds, moving) => {
      const offsets = side(ds);
      target.loft(offsets.map(d => {
        const end = d < 5 ? .45 - .036*d : .27 - .21 * ((d-4.96)/.51) ** 2;
        return [[0,.04],[end,.004],[end,-.038],[0,-.05]].map(([z,h]) =>
          [s*d, wingY(d)+h-(moving ? 1 : 0), z+(moving ? 0 : .08)]);
      }), (i,j) => j === 3 ? navy : stripe(Math.min(offsets[i],offsets[i+1])), scarlet);
    };
    trailing(body, [0,1.65], false);
    trailing(body, [4.96,5.19,5.38,5.47], false);
    const flap = part();
    trailing(flap, [1.67,3.42,4.01,4.16,4.33,4.94], true);
    const flapMesh = flap.mesh(paint);
    flapMesh.position.set(0,1,.08);
    ailerons.push(flapMesh);
    group.add(flapMesh);
    lights.rod([s*5.45,1.095,-.21],[s*5.49,1.095,-.085],.064,s<0 ? 0xff302b : 0x4dffad);

    // Compass insignia on each wing.
    function emblem(x,z) {
      const d = 2.45 + x;
      return [s*d, wingY(d)+.153-.016*z, z-.88];
    }
    const center = emblem(0,0);
    const star = ring(8,t => {
      const r = Math.cos(4*t) > 0 ? .46 : .14;
      return emblem(r*Math.sin(t),r*Math.cos(t));
    });
    for (let j = 0; j < 8; j++) {
      body.tri(center, star[j], star[(j+s+8)%8], j%2 ? 0xffcf6d : ivory);
    }

    const tail = side([0,1.28,1.59,1.91,2.12]);
    body.loft(tail.map(d => [[2.17+.28*d,.47],[2.36+.26*d,.535],
      [3.26,.49],[3.26,.39],[2.33+.25*d,.385]].map(([z,y]) => [s*d,y,z])),
      i => Math.min(tail[i],tail[i+1]) === 1.28 ? ivory : red, red);
    elevator.loft(tail.map(d => [[0,.045],[.43-.15*d,.012],[.43-.15*d,-.036],[0,-.05]]
      .map(([z,y]) => [s*d,y,z])), i => Math.min(tail[i],tail[i+1]) === 1.28 ? ivory : red, scarlet);
  }
  const fin = [
    [.32,1.99,3.83,.12],[.57,2.12,3.88,.115],[1.22,2.74,3.81,.088],
    [1.47,2.9,3.76,.079],[1.62,3.01,3.71,.062],[1.74,3.18,3.58,.043]
  ];
  body.loft(fin.map(([y,f,b,w]) => [[0,f],[-w,f+.11],[-w*.6,b-.14],[0,b],
    [w*.6,b-.14],[w,f+.11]].map(([x,z]) => [x,y,z])),
    i => [scarlet,red,ivory,red,orange][i], orange);
  lights.rod([0,1.73,3.38],[0,1.8,3.38],.053,0xff6735);
  lights.rod([0,.41,3.81],[0,.41,3.89],.053,ivory);
  const tailFlap = elevator.mesh(paint);
  tailFlap.position.set(0,.44,3.28);
  const lamps = lights.mesh(new THREE.MeshBasicMaterial({vertexColors: true}));
  lamps.castShadow = false;
  group.add(body.mesh(paint), lamps, tailFlap);

  prop.loft(hull([[-.43,0,.038,.038],[-.31,0,.18,.18],[-.1,0,.24,.24],
    [.07,0,.245,.245],[.22,0,.19,.19]]), i => [yellow,red,ivory,navy][i], orange);
  for (const s of [-1,1]) {
    prop.loft([[.14,.05],[.91,.119],[1.21,.094],[1.36,.075],[1.41,.03]]
      .map(([r,w]) => ring(6,t => [s*w*Math.cos(t),s*r,-.037*Math.sin(t)])),
      i => i === 2 ? yellow : navy, navy);
  }
  const rotor = prop.mesh(paint);
  rotor.position.set(0,.05,-3.17);
  rotor.castShadow = false;
  group.add(rotor);

  let previousTime = 0;
  function update(timeSeconds, speed = 0, bank = 0, pitch = 0) {
    const dt = THREE.MathUtils.clamp(timeSeconds - previousTime, 0, .1);
    previousTime = timeSeconds;
    rotor.rotation.z = (rotor.rotation.z + dt * (16 + Math.min(56, speed))) % tau;
    ailerons[0].rotation.x = -THREE.MathUtils.clamp(bank*.55, -.4, .4);
    ailerons[1].rotation.x = -ailerons[0].rotation.x;
    tailFlap.rotation.x = -THREE.MathUtils.clamp(pitch*.69, -.35, .35);
  }
  return {group, update};
}
