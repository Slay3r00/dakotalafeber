// The person in the office: built from simple rounded shapes and posed by joint angles, with no model files.
import {
  BufferAttribute, BufferGeometry, CanvasTexture, CylinderGeometry, Group, Mesh, MeshStandardMaterial,
  PlaneGeometry, RoundedBoxGeometry, SphereGeometry, SRGBColorSpace, TorusGeometry,
} from './vendor/three.mjs?v=2745d9ff';
import { bendLeg, damp, mix } from './office-core.mjs?v=6675aad3';

const THIGH = 0.42;
const SHIN = 0.42;
const ANKLE = 0.085;
export const FIGURE_SCALE = 0.95;

const material = (color, roughness = 0.8, extra = {}) => new MeshStandardMaterial({ color, roughness, ...extra });

// Skins a smooth surface over cross-sections: [height, half width, half depth, shift x, shift z].
export function loft(sections, { around = 22, between = 5, square = 2.3 } = {}) {
  const at = index => sections[Math.max(0, Math.min(sections.length - 1, index))];
  const rings = [];
  for (let i = 0; i < sections.length - 1; i++) for (let k = 0; k < between; k++) rings.push([0, 1, 2, 3, 4].map(axis => {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)].map(section => section[axis] ?? 0);
    const t = k / between;
    return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3);
  }));
  rings.push([0, 1, 2, 3, 4].map(axis => sections.at(-1)[axis] ?? 0));
  const positions = [];
  const faces = [];
  const curve = value => Math.sign(value) * Math.abs(value) ** (2 / square);
  for (const [y, width, depth, x, z] of rings) for (let i = 0; i < around; i++) {
    const angle = (i / around) * Math.PI * 2;
    positions.push(x + Math.max(0, width) * curve(Math.cos(angle)), y, z + Math.max(0, depth) * curve(Math.sin(angle)));
  }
  for (let r = 0; r < rings.length - 1; r++) for (let i = 0; i < around; i++) {
    const [a, b] = [r * around + i, r * around + ((i + 1) % around)];
    faces.push(a, a + around, b, b, a + around, b + around);
  }
  for (const [ring, up] of [[0, false], [rings.length - 1, true]]) {
    const middle = positions.length / 3;
    positions.push(rings[ring][3], rings[ring][0], rings[ring][4]);
    for (let i = 0; i < around; i++) {
      const [a, b] = [ring * around + i, ring * around + ((i + 1) % around)];
      faces.push(...(up ? [a, middle, b] : [a, b, middle]));
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute('uv', new BufferAttribute(new Float32Array((positions.length / 3) * 2), 2));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  return geometry;
}

function backPrint() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const draw = canvas.getContext('2d');
  draw.font = '800 132px Manrope, Arial, sans-serif';
  draw.textAlign = 'center';
  draw.textBaseline = 'middle';
  draw.fillStyle = '#f1f2f4';
  draw.fillText('D', 84, 122);
  draw.fillStyle = '#ff7045';
  draw.fillText('L', 172, 122);
  draw.font = '500 25px "DM Mono", monospace';
  draw.fillStyle = '#aeb6c4';
  draw.fillText('DIGITAL FORENSICS', 128, 214);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

export function createFigure() {
  const cloth = material('#2b303c', 0.92);
  const trim = material('#ff7045', 0.7);
  const jeans = material('#34486b', 0.9);
  const skin = material('#d9a07c', 0.62);
  const hair = material('#2a1d17', 0.75);
  const beard = material('#38271f', 0.85);
  const white = material('#eceef2', 0.6);
  const dark = material('#14161b', 0.4, { metalness: 0.25 });
  const eyeWhite = material('#f7f5f1', 0.3);

  const root = new Group();
  root.scale.setScalar(FIGURE_SCALE);
  const add = (parent, geometry, look, [x, y, z] = [0, 0, 0], [rx, ry, rz] = [0, 0, 0]) => {
    const mesh = new Mesh(geometry, look);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, rz);
    mesh.castShadow = mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  const joint = (parent, x, y, z) => {
    const group = new Group();
    group.position.set(x, y, z);
    parent.add(group);
    return group;
  };

  const hips = joint(root, 0, 0.91, 0);
  add(hips, loft([[-0.075, 0.1, 0.07], [-0.05, 0.146, 0.1], [0, 0.163, 0.118], [0.07, 0.15, 0.11]]), jeans);

  const torso = joint(hips, 0, 0.04, 0);
  add(torso, loft([[-0.045, 0.15, 0.115], [-0.035, 0.172, 0.132], [0.01, 0.178, 0.136], [0.12, 0.17, 0.128], [0.26, 0.182, 0.13, 0, 0.004], [0.38, 0.198, 0.128, 0, 0], [0.465, 0.182, 0.108, 0, -0.006], [0.515, 0.115, 0.085, 0, -0.008], [0.55, 0.07, 0.066, 0, -0.004]], { around: 28 }), cloth);
  add(torso, new RoundedBoxGeometry(0.21, 0.12, 0.05, 3, 0.024), cloth, [0, 0.085, 0.118], [-0.05, 0, 0]);
  add(torso, new TorusGeometry(0.083, 0.036, 10, 24), cloth, [0, 0.535, -0.028], [Math.PI / 2 - 0.42, 0, 0]);
  for (const side of [-1, 1]) add(torso, new CylinderGeometry(0.0045, 0.0045, 0.13, 6), trim, [side * 0.034, 0.425, 0.133], [-0.12, 0, side * 0.05]);
  const print = add(torso, new PlaneGeometry(0.2, 0.2), new MeshStandardMaterial({ map: backPrint(), transparent: true, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -4 }), [0, 0.3, -0.1345], [0.02, Math.PI, 0]);
  print.castShadow = false;

  add(torso, new CylinderGeometry(0.05, 0.056, 0.13, 16), skin, [0, 0.575, 0.002]);
  const head = joint(torso, 0, 0.625, 0.012);
  const face = joint(head, 0, 0, 0);
  face.scale.setScalar(1.12);
  add(face, loft([[-0.004, 0.022, 0.026, 0, 0.04], [0.012, 0.046, 0.05, 0, 0.032], [0.045, 0.064, 0.072, 0, 0.018], [0.09, 0.074, 0.086, 0, 0.007], [0.14, 0.078, 0.092, 0, 0], [0.185, 0.074, 0.088, 0, -0.004], [0.222, 0.05, 0.062, 0, -0.008], [0.236, 0.012, 0.016, 0, -0.008]], { square: 2.15 }), skin);
  add(face, loft([[-0.009, 0.022, 0.027, 0, 0.041], [0.008, 0.049, 0.053, 0, 0.033], [0.036, 0.0655, 0.0725, 0, 0.0205], [0.06, 0.0712, 0.0785, 0, 0.0125], [0.074, 0.071, 0.077, 0, 0.0085]], { square: 2.15 }), beard);
  add(face, new RoundedBoxGeometry(0.032, 0.007, 0.012, 2, 0.003), material('#a8604f', 0.7), [0, 0.05, 0.087]);
  add(face, new RoundedBoxGeometry(0.052, 0.01, 0.016, 2, 0.005), beard, [0, 0.0645, 0.0865]);
  add(face, loft([[0.082, 0.0145, 0.014, 0, 0.094], [0.092, 0.0125, 0.017, 0, 0.0955], [0.125, 0.0068, 0.01, 0, 0.09]], { around: 12 }), skin);
  for (const side of [-1, 1]) add(face, new SphereGeometry(0.018, 12, 10), skin, [side * 0.078, 0.105, -0.004]).scale.set(0.55, 1.1, 0.8);
  // A swept top, close sides.
  add(face, loft([[0.075, 0.0745, 0.062, 0, -0.03], [0.12, 0.0815, 0.074, 0, -0.024], [0.165, 0.0825, 0.083, 0, -0.016], [0.2, 0.081, 0.094, 0, -0.003], [0.232, 0.071, 0.09, 0, 0.004], [0.258, 0.048, 0.064, 0, 0.004], [0.268, 0.012, 0.02, 0, 0]], { square: 2.4 }), hair);
  const eyes = joint(face, 0, 0.117, 0);
  for (const side of [-1, 1]) {
    add(eyes, new SphereGeometry(0.0125, 14, 10), eyeWhite, [side * 0.031, 0, 0.0795]).scale.set(1.1, 0.85, 0.55);
    add(eyes, new SphereGeometry(0.0068, 12, 10), material('#2f4a3c', 0.25), [side * 0.031, 0, 0.0855]).scale.z = 0.5;
    add(face, new RoundedBoxGeometry(0.034, 0.0075, 0.012, 2, 0.0035), hair, [side * 0.031, 0.1415, 0.0835], [0, side * 0.18, -side * 0.08]);
    add(face, new TorusGeometry(0.0235, 0.0024, 8, 26), dark, [side * 0.031, 0.116, 0.0965], [0, side * 0.12, 0]);
    add(face, new RoundedBoxGeometry(0.004, 0.005, 0.096, 1, 0.0015), dark, [side * 0.0725, 0.12, 0.048], [0, -side * 0.12, 0]);
    // Headset cups.
    add(face, new CylinderGeometry(0.036, 0.036, 0.026, 22), dark, [side * 0.092, 0.108, -0.004], [0, 0, Math.PI / 2]);
    add(face, new TorusGeometry(0.029, 0.0042, 8, 24), trim, [side * 0.1055, 0.108, -0.004], [0, Math.PI / 2, 0]);
  }
  add(face, new RoundedBoxGeometry(0.016, 0.0035, 0.004, 1, 0.0015), dark, [0, 0.119, 0.098]);
  add(face, new TorusGeometry(0.0975, 0.009, 10, 30, Math.PI), dark, [0, 0.176, -0.004]).scale.set(0.98, 1.06, 1.6);
  for (const side of [-1, 1]) add(face, new RoundedBoxGeometry(0.012, 0.062, 0.02, 2, 0.004), dark, [side * 0.0945, 0.152, -0.004]);
  add(face, new TorusGeometry(0.075, 0.0032, 6, 20, 1.15), dark, [-0.03, 0.084, 0.022], [Math.PI / 2, 0, 1.95]);
  add(face, new SphereGeometry(0.0085, 10, 8), dark, [-0.05, 0.05, 0.1]).scale.set(1.5, 1, 1);

  const arms = [-1, 1].map(side => {
    const shoulder = joint(torso, side * 0.182, 0.438, -0.004);
    add(shoulder, loft([[-0.285, 0.036, 0.037], [-0.26, 0.0505, 0.0515], [-0.12, 0.0575, 0.0585], [-0.02, 0.0645, 0.066], [0.025, 0.056, 0.06], [0.05, 0.034, 0.04], [0.058, 0.008, 0.01]], { around: 20, square: 2 }), cloth);
    const elbow = joint(shoulder, 0, -0.265, 0);
    add(elbow, new SphereGeometry(0.052, 16, 12), cloth);
    add(elbow, loft([[-0.22, 0.036, 0.036], [-0.212, 0.043, 0.043], [-0.185, 0.0405, 0.0405], [-0.16, 0.047, 0.047], [-0.08, 0.05, 0.05], [0, 0.0505, 0.0515], [0.025, 0.036, 0.037]], { around: 20, square: 2 }), cloth);
    const wrist = joint(elbow, 0, -0.225, 0);
    add(wrist, loft([[-0.105, 0.012, 0.02, 0, 0.012], [-0.09, 0.017, 0.032, 0, 0.01], [-0.045, 0.021, 0.038, 0, 0.004], [0, 0.021, 0.028], [0.03, 0.022, 0.026]], { around: 14 }), skin);
    add(wrist, new SphereGeometry(0.012, 10, 8), skin, [-side * 0.006, -0.042, 0.042]).scale.set(1, 2.3, 1);
    return { side, shoulder, elbow, wrist };
  });
  // A smartwatch on the left wrist.
  add(arms[1].wrist, new CylinderGeometry(0.029, 0.029, 0.02, 18), dark, [0, 0.012, 0]);

  const legs = [-1, 1].map(side => {
    const hip = joint(hips, side * 0.086, 0, 0);
    add(hip, loft([[-0.445, 0.04, 0.043], [-0.41, 0.0595, 0.0625], [-0.3, 0.066, 0.07], [-0.12, 0.081, 0.088], [-0.03, 0.087, 0.1], [0.05, 0.06, 0.07]], { around: 20, square: 2.1 }), jeans);
    const knee = joint(hip, 0, -THIGH, 0);
    add(knee, new SphereGeometry(0.061, 16, 12), jeans);
    add(knee, loft([[-0.4, 0.052, 0.056], [-0.36, 0.05, 0.054], [-0.15, 0.056, 0.063], [0, 0.0595, 0.0625], [0.03, 0.042, 0.044]], { around: 20, square: 2.1 }), jeans);
    const ankle = joint(knee, 0, -SHIN, 0);
    add(ankle, new RoundedBoxGeometry(0.09, 0.024, 0.258, 3, 0.011), white, [0, -0.073, 0.05]);
    add(ankle, loft([[-0.062, 0.043, 0.125, 0, 0.052], [-0.035, 0.044, 0.12, 0, 0.05], [-0.008, 0.043, 0.085, 0, 0.022], [0.03, 0.042, 0.052, 0, 0]], { around: 20 }), material('#3a3f4c', 0.8));
    for (const lace of [0, 1, 2]) add(ankle, new RoundedBoxGeometry(0.046, 0.006, 0.008, 1, 0.002), white, [0, 0.001 - lace * 0.0125, 0.078 + lace * 0.024], [0.4, 0, 0]);
    return { hip, knee, ankle };
  });

  // ---- Poses. Every pose has the same numbers, so any two can be blended.
  // Feet are placed relative to the hips and the legs bend to reach them.
  const standing = time => ({
    height: 0.915 + Math.sin(time * 1.7) * 0.003, lean: 0, curl: 0.03 + Math.sin(time * 1.7) * 0.012, twist: Math.sin(time * 0.4) * 0.03,
    nod: 0.03 + Math.sin(time * 0.7) * 0.03, look: Math.sin(time * 0.33) * 0.35 * Math.max(0, Math.sin(time * 0.21)),
    footL: 0.03, footR: -0.03, liftL: 0, liftR: 0, tipL: 0, tipR: 0, splay: 0.05,
    armL: 0.04 + Math.sin(time * 1.7) * 0.015, armR: 0.02, outL: 0.13, outR: 0.13, bendL: 0.28, bendR: 0.3, handL: 0, handR: 0,
  });
  // One cycle covers two steps. A planted foot moves straight back, so it never slides on the floor.
  const STRIDE = 0.37;
  const foot = cycle => {
    const t = ((cycle % 1) + 1) % 1;
    if (t < 0.5) return { at: mix(STRIDE, -STRIDE, t * 2), lift: 0, tip: t > 0.4 ? (t - 0.4) * 3 : 0 };
    const swing = (t - 0.5) * 2;
    return { at: mix(-STRIDE, STRIDE, swing * swing * (3 - 2 * swing)), lift: Math.sin(swing * Math.PI) * 0.1, tip: mix(0.35, -0.22, swing) };
  };
  const walking = cycle => {
    const [left, right] = [foot(cycle), foot(cycle + 0.5)];
    const swing = Math.cos(cycle * Math.PI * 2);
    return {
      height: 0.872 + Math.cos(cycle * Math.PI * 4 + Math.PI) * 0.014, lean: 0.04, curl: 0.03, twist: -swing * 0.12, nod: 0, look: swing * 0.05,
      footL: left.at, footR: right.at, liftL: left.lift, liftR: right.lift, tipL: left.tip, tipR: right.tip, splay: 0.02,
      armL: -swing * 0.5, armR: swing * 0.5, outL: 0.1, outR: 0.1, bendL: 0.42 - swing * 0.18, bendR: 0.42 + swing * 0.18, handL: 0, handR: 0,
    };
  };
  const seated = (time, height, reach) => ({
    ...standing(time), height, lean: 0, curl: 0.1 + Math.sin(time * 1.7) * 0.01, footL: reach, footR: reach - 0.05, splay: 0.12,
  });
  const perched = time => ({ ...seated(time, 0.59, 0.36), armL: 0.5, armR: 0.5, outL: 0.1, outR: 0.1, bendL: 0.85, bendR: 0.85 });
  const typing = (time, active) => {
    const tap = (speed, offset) => active ? Math.max(0, Math.sin(time * speed + offset)) * 0.07 : 0;
    return {
      ...seated(time, 0.59, 0.36), curl: 0.13, nod: active ? 0.02 : 0.05, look: active ? Math.sin(time * 0.5) * 0.22 : Math.sin(time * 0.3) * 0.12,
      armL: 0.72, armR: 0.72, outL: -0.06, outR: -0.06, bendL: 0.86 + tap(17, 0), bendR: 0.86 + tap(14, 2), handL: -0.1 + tap(21, 1), handR: -0.1 + tap(19, 3),
    };
  };
  const lounging = time => ({
    ...seated(time, 0.5, 0.52), lean: -0.2, curl: -0.02, nod: 0.12, footR: 0.4, splay: 0.2,
    armL: 0.45, armR: 0.5, outL: 0.42, outR: 0.12, bendL: 0.75, bendR: 0.85, handL: 0, handR: 0,
  });

  let pose = standing(0);
  function apply() {
    hips.position.y = pose.height;
    hips.rotation.x = pose.lean;
    torso.rotation.set(pose.curl, pose.twist, 0);
    head.rotation.set(pose.nod - pose.curl * 0.6 - pose.lean * 0.7, pose.look - pose.twist, 0);
    legs.forEach(({ hip, knee, ankle }, index) => {
      const key = index ? 'L' : 'R';
      const bend = bendLeg(pose[`foot${key}`], ANKLE + pose[`lift${key}`] - pose.height, THIGH, SHIN);
      hip.rotation.set(-bend.thigh - pose.lean, 0, (index ? 1 : -1) * pose.splay, 'ZXY');
      knee.rotation.x = bend.knee;
      ankle.rotation.set(bend.thigh - bend.knee + pose[`tip${key}`], 0, (index ? -1 : 1) * pose.splay);
    });
    arms.forEach(({ side, shoulder, elbow, wrist }) => {
      const key = side > 0 ? 'L' : 'R';
      shoulder.rotation.set(-pose[`arm${key}`], 0, side * pose[`out${key}`], 'ZXY');
      elbow.rotation.x = -pose[`bend${key}`];
      wrist.rotation.x = -pose[`hand${key}`];
    });
  }
  apply();

  return {
    root,
    cycleLength: STRIDE * 4 * FIGURE_SCALE,
    // `state` is standing, walking, perched, typing, resting (at the desk) or lounging.
    // While he sits down or gets up, `feet` is how far ahead of his hips they stay planted.
    update(dt, time, state, cycle, feet = null) {
      const goal = state === 'walking' ? walking(cycle) : state === 'typing' ? typing(time, true) : { standing, perched, lounging, resting: () => typing(time, false) }[state](time);
      for (const key in goal) pose[key] = damp(pose[key], goal[key], state === 'walking' ? 14 : 7, dt);
      if (feet !== null) { pose.footL = feet / FIGURE_SCALE + 0.02; pose.footR = feet / FIGURE_SCALE - 0.03; }
      const blink = time % 4.3;
      eyes.scale.y = blink < 0.14 ? Math.max(0.1, Math.abs(blink - 0.07) / 0.07) : 1;
      apply();
    },
  };
}
