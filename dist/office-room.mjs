// The office itself: walls, furniture, lights and the pictures on its screens and walls.
// Everything is drawn in code; the credentials and projects shown come from the page.
import {
  AdditiveBlending, BoxGeometry, CanvasTexture, CapsuleGeometry, CircleGeometry, ConeGeometry, CylinderGeometry,
  DirectionalLight, DoubleSide, Group, HemisphereLight, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry,
  PointLight, RepeatWrapping, RoundedBoxGeometry, SphereGeometry, Sprite, SpriteMaterial, SRGBColorSpace, TorusGeometry,
  mergeGeometries,
} from './vendor/three.mjs?v=2745d9ff';
import { ROOM, STATIONS } from './office-core.mjs?v=6675aad3';
import { loft } from './office-figure.mjs?v=3a13b839';

export const SCREEN = { width: 0.86, height: 0.86 * 9 / 16, y: 1.2, z: -2.86 };
const HALF = Math.PI / 2;

// Repeatable randomness, so the room looks the same on every visit.
function randomizer(seed) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}

function picture(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'), width, height);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function wrapText(draw, text, x, y, width, line, most = 3) {
  const rows = [];
  let row = '';
  for (const word of text.split(/\s+/)) {
    if (row && draw.measureText(`${row} ${word}`).width > width) { rows.push(row); row = word; } else row = row ? `${row} ${word}` : word;
  }
  rows.push(row);
  if (rows.length > most) rows.splice(most - 1, Infinity, `${rows[most - 1]}…`);
  rows.forEach((value, index) => draw.fillText(value, x, y + index * line));
  return y + rows.length * line;
}

const woodFloor = () => {
  const texture = picture(1024, 1024, (draw, width, height) => {
    const random = randomizer(11);
    const plank = width / 8;
    for (let column = 0; column < 8; column++) {
      let y = -random() * 400;
      while (y < height) {
        const length = 300 + random() * 260;
        const light = 25 + random() * 8;
        draw.fillStyle = `hsl(${22 + random() * 6} ${30 + random() * 8}% ${light}%)`;
        draw.fillRect(column * plank, y, plank, length);
        for (let i = 0; i < 26; i++) {
          draw.strokeStyle = `hsl(20 35% ${light - 6 + random() * 9}% / .35)`;
          draw.beginPath();
          const x = column * plank + random() * plank;
          draw.moveTo(x, y);
          draw.bezierCurveTo(x + random() * 8 - 4, y + length * 0.3, x + random() * 8 - 4, y + length * 0.6, x, y + length);
          draw.stroke();
        }
        draw.fillStyle = '#120b08';
        draw.fillRect(column * plank, y, plank, 2.5);
        y += length;
      }
      draw.fillStyle = '#120b08';
      draw.fillRect(column * plank, 0, 2.5, height);
    }
  });
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.repeat.set(3.2, 2.6);
  return texture;
};

const cityNight = () => picture(1024, 720, (draw, width, height) => {
  const random = randomizer(29);
  const sky = draw.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, '#0a1230');
  sky.addColorStop(0.55, '#2a2a5c');
  sky.addColorStop(0.85, '#8a4a5e');
  sky.addColorStop(1, '#e07a4c');
  draw.fillStyle = sky;
  draw.fillRect(0, 0, width, height);
  draw.fillStyle = '#fff';
  for (let i = 0; i < 90; i++) { draw.globalAlpha = random() * 0.7; draw.fillRect(random() * width, random() * height * 0.45, 2, 2); }
  draw.globalAlpha = 1;
  draw.fillStyle = '#f7efdc';
  draw.beginPath(); draw.arc(790, 130, 38, 0, 7); draw.fill();
  for (const [shade, low, high, lit] of [['#2b2c55', 210, 380, 0.25], ['#1a1d3d', 130, 330, 0.4], ['#0d1024', 60, 240, 0.5]]) {
    let x = -20;
    while (x < width) {
      const w = 46 + random() * 74;
      const h = low + random() * (high - low);
      draw.fillStyle = shade;
      draw.fillRect(x, height - h, w, h);
      if (random() > 0.7) draw.fillRect(x + w / 2 - 2, height - h - 40, 4, 40);
      for (let wy = height - h + 12; wy < height - 8; wy += 15) for (let wx = x + 7; wx < x + w - 9; wx += 13) {
        if (random() > lit) continue;
        draw.fillStyle = random() > 0.25 ? '#ffd58c' : '#9fd6ff';
        draw.globalAlpha = 0.35 + random() * 0.6;
        draw.fillRect(wx, wy, 6, 8);
        draw.globalAlpha = 1;
      }
      x += w + random() * 10;
    }
  }
});

const caseBoard = projects => picture(1024, 616, (draw, width, height) => {
  const random = randomizer(5);
  draw.fillStyle = '#a5794f';
  draw.fillRect(0, 0, width, height);
  for (let i = 0; i < 9000; i++) {
    draw.fillStyle = random() > 0.5 ? '#8a6240' : '#bd9063';
    draw.globalAlpha = 0.45;
    draw.fillRect(random() * width, random() * height, 3, 3);
  }
  draw.globalAlpha = 1;
  const spots = [[215, 165, -0.05], [735, 150, 0.04], [250, 455, 0.04], [765, 445, -0.045]];
  const notes = projects.slice(0, 4);
  // The string runs behind the notes so they stay readable.
  draw.strokeStyle = '#d2342a';
  draw.lineWidth = 6;
  for (const [a, b] of [[0, 1], [1, 3], [3, 2], [2, 0], [0, 3]]) if (notes[a] && notes[b]) { draw.beginPath(); draw.moveTo(spots[a][0], spots[a][1]); draw.lineTo(spots[b][0], spots[b][1]); draw.stroke(); }
  notes.forEach(({ name, detail }, index) => {
    const [x, y, turn] = spots[index];
    draw.save();
    draw.translate(x, y);
    draw.rotate(turn);
    draw.shadowColor = '#0008'; draw.shadowBlur = 14; draw.shadowOffsetY = 6;
    draw.fillStyle = index % 2 ? '#fff4c9' : '#f7f5ef';
    draw.fillRect(-165, -110, 330, 220);
    draw.shadowColor = 'transparent';
    draw.fillStyle = '#ff7045';
    draw.fillRect(-165, -110, 330, 9);
    draw.fillStyle = '#16181d';
    draw.font = '700 34px Manrope, Arial, sans-serif';
    draw.fillText(name, -145, -52, 290);
    draw.fillStyle = '#4b505c';
    draw.font = '500 21px Manrope, Arial, sans-serif';
    wrapText(draw, detail, -145, -14, 292, 28, 4);
    draw.restore();
  });
  notes.forEach((_, index) => {
    const [x, y] = spots[index];
    draw.fillStyle = '#ef4a3a';
    draw.beginPath(); draw.arc(x, y - 96, 11, 0, 7); draw.fill();
    draw.fillStyle = '#ffb1a6';
    draw.beginPath(); draw.arc(x - 3, y - 100, 4, 0, 7); draw.fill();
  });
});

const certificate = ({ title, issuer, seal, date }) => picture(384, 288, (draw, width, height) => {
  draw.fillStyle = '#f6f1e4';
  draw.fillRect(0, 0, width, height);
  draw.strokeStyle = '#b98b4c';
  draw.lineWidth = 5;
  draw.strokeRect(15, 15, width - 30, height - 30);
  draw.lineWidth = 1.5;
  draw.strokeRect(24, 24, width - 48, height - 48);
  draw.textAlign = 'center';
  draw.fillStyle = '#c0471f';
  draw.font = '700 21px Manrope, Arial, sans-serif';
  draw.fillText(issuer.toUpperCase(), width / 2, 66, 300);
  draw.fillStyle = '#20242c';
  draw.font = '700 25px Georgia, serif';
  const end = wrapText(draw, title, width / 2, 106, 300, 30, 3);
  draw.fillStyle = '#6a6f7a';
  draw.font = '500 16px "DM Mono", monospace';
  draw.fillText(date, width / 2, Math.max(end + 4, 178), 300);
  draw.fillStyle = '#ff7045';
  draw.beginPath(); draw.arc(width / 2, 228, 24, 0, 7); draw.fill();
  draw.fillStyle = '#fff';
  draw.font = '700 15px "DM Mono", monospace';
  draw.fillText(seal, width / 2, 233, 42);
});

const neonSign = () => picture(1024, 256, (draw, width, height) => {
  draw.textAlign = 'center';
  draw.textBaseline = 'middle';
  draw.font = 'italic 400 118px Georgia, serif';
  draw.shadowColor = '#ff5a28';
  for (const blur of [60, 30, 12]) { draw.shadowBlur = blur; draw.fillStyle = '#ff7f55'; draw.fillText('trust, but verify', width / 2, height / 2); }
  draw.shadowBlur = 0;
  draw.fillStyle = '#ffe9de';
  draw.fillText('trust, but verify', width / 2, height / 2);
});

const softGlow = () => picture(128, 128, draw => {
  const glow = draw.createRadialGradient(64, 64, 0, 64, 64, 64);
  glow.addColorStop(0, 'rgba(255,255,255,1)');
  glow.addColorStop(0.35, 'rgba(255,255,255,.38)');
  glow.addColorStop(1, 'rgba(255,255,255,0)');
  draw.fillStyle = glow;
  draw.fillRect(0, 0, 128, 128);
});

// Joins everything in a group that shares a material into one shape, so the room draws quickly.
function bake(group) {
  const byMaterial = new Map();
  const finished = [];
  group.updateMatrixWorld(true);
  const inverse = group.matrixWorld.clone().invert();
  group.traverse(item => {
    if (!item.isMesh || item.userData.keep) return;
    const key = `${item.material.uuid}${item.castShadow}`;
    if (!byMaterial.has(key)) byMaterial.set(key, { material: item.material, castShadow: item.castShadow, parts: [] });
    let geometry = item.geometry.index ? item.geometry.toNonIndexed() : item.geometry.clone();
    for (const name of Object.keys(geometry.attributes)) if (!['position', 'normal', 'uv'].includes(name)) geometry.deleteAttribute(name);
    geometry = geometry.applyMatrix4(inverse.clone().multiply(item.matrixWorld));
    byMaterial.get(key).parts.push(geometry);
    finished.push(item);
  });
  finished.forEach(item => item.removeFromParent());
  for (const { material, castShadow, parts } of byMaterial.values()) {
    const mesh = new Mesh(mergeGeometries(parts), material);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = !material.isMeshBasicMaterial;
    group.add(mesh);
  }
}

export function createRoom({ credentials, projects, detailed }) {
  const root = new Group();
  const walls = { back: new Group(), left: new Group(), right: new Group(), front: new Group() };
  const furniture = new Group();
  const live = new Group();
  root.add(furniture, live, ...Object.values(walls));
  const targets = [];
  const glowTexture = softGlow();

  const matte = (color, roughness = 0.85, extra = {}) => new MeshStandardMaterial({ color, roughness, ...extra });
  const lit = (color, options = {}) => new MeshBasicMaterial({ color, ...options });
  const look = {
    wall: matte('#39435a', 0.95), panel: matte('#2a3245', 0.9), trim: matte('#1d2331', 0.7), oak: matte('#8a5a36', 0.6), walnut: matte('#4a2f20', 0.55),
    black: matte('#15171c', 0.45, { metalness: 0.2 }), steel: matte('#8d95a3', 0.35, { metalness: 0.75 }), graphite: matte('#262a33', 0.6, { metalness: 0.25 }),
    white: matte('#e8e9ec', 0.6), couch: matte('#3d6470', 0.95), couchDark: matte('#335560', 0.95), cushion: matte('#e0683f', 0.95), leaf: matte('#3f7d4e', 0.8),
    leafDark: matte('#2c5f3a', 0.8), clay: matte('#b9603d', 0.85), paper: matte('#f1ede2', 0.9), glass: matte('#b7d3df', 0.1, { transparent: true, opacity: 0.35 }),
    orange: lit('#ff7a4d'), teal: lit('#4fe0c8'), green: lit('#6dff8a'), red: lit('#ff5a4d'), warm: lit('#ffe2b0'), blueTool: matte('#2f62c4', 0.5), yellow: matte('#e9b949', 0.6),
  };
  const add = (parent, geometry, material, [x, y, z] = [0, 0, 0], [rx, ry, rz] = [0, 0, 0], shadow = true) => {
    const mesh = new Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, rz);
    mesh.castShadow = shadow && !material.isMeshBasicMaterial;
    mesh.receiveShadow = !material.isMeshBasicMaterial;
    parent.add(mesh);
    return mesh;
  };
  const box = (parent, material, [w, h, d], at, turn, round = 0.012) => add(parent, round ? new RoundedBoxGeometry(w, h, d, 2, Math.min(round, w / 2.01, h / 2.01, d / 2.01)) : new BoxGeometry(w, h, d), material, at, turn);
  const rod = (parent, material, top, bottom, height, at, turn, sides = 20) => add(parent, new CylinderGeometry(top, bottom, height, sides), material, at, turn);
  const glow = (parent, color, size, at, strength = 0.5) => {
    const sprite = new Sprite(new SpriteMaterial({ map: glowTexture, color, transparent: true, opacity: strength, blending: AdditiveBlending, depthWrite: false, depthTest: false }));
    sprite.scale.set(...(Array.isArray(size) ? size : [size, size]), 1);
    sprite.position.set(...at);
    parent.add(sprite);
    return sprite;
  };
  const wash = (parent, color, [w, h], place, strength) => {
    const mesh = add(parent, new PlaneGeometry(w, h), new MeshBasicMaterial({ map: glowTexture, color, transparent: true, opacity: strength, blending: AdditiveBlending, depthWrite: false }), place, [0, 0, 0], false);
    mesh.userData.keep = true;
  };
  const at = (parent, x, y, z, turn = 0) => {
    const group = new Group();
    group.position.set(x, y, z);
    group.rotation.y = turn;
    parent.add(group);
    return group;
  };

  // ---- Shell. Walls face inward only, so whichever one is between the camera and the room disappears.
  const floor = add(live, new PlaneGeometry(ROOM.x * 2, ROOM.z * 2), matte('#ffffff', 0.55, { map: woodFloor() }), [0, 0, 0], [-HALF, 0, 0], false);
  floor.userData.floor = true;
  targets.push(floor);
  box(furniture, look.trim, [ROOM.x * 2 + 0.24, 0.2, ROOM.z * 2 + 0.24], [0, -0.105, 0], [0, 0, 0], 0);
  const shell = (wall, length, position, turn) => {
    const place = at(wall, position[0], 0, position[1], turn);
    const flat = (material, height, y, out) => add(place, new PlaneGeometry(length, height), material, [0, y, out], [0, 0, 0], false);
    flat(look.wall, ROOM.height, ROOM.height / 2, 0);
    flat(look.panel, 0.95, 0.475, 0.004);
    const edge = (material, [h, d], y) => add(place, new BoxGeometry(length, h, d), material, [0, y, d / 2], [0, 0, 0], false);
    edge(look.trim, [0.12, 0.025], 0.06);
    edge(look.trim, [0.035, 0.03], 0.96);
    edge(look.trim, [0.06, 0.05], ROOM.height - 0.03);
    add(place, new BoxGeometry(length + 0.24, 0.02, 0.12), look.trim, [0, ROOM.height, -0.06], [0, 0, 0], false);
    for (let x = -length / 2 + 0.65; x < length / 2; x += 0.65) add(place, new BoxGeometry(0.02, 0.8, 0.014), look.trim, [x, 0.53, 0.008], [0, 0, 0], false);
    return place;
  };
  const backWall = shell(walls.back, ROOM.x * 2, [0, -ROOM.z], 0);
  const leftWall = shell(walls.left, ROOM.z * 2, [-ROOM.x, 0], HALF);
  const rightWall = shell(walls.right, ROOM.z * 2, [ROOM.x, 0], -HALF);
  const frontWall = shell(walls.front, ROOM.x * 2, [0, ROOM.z], Math.PI);

  // ---- Desk, three screens, keyboard, chair
  const desk = at(furniture, 0, 0, -2.78);
  box(desk, look.oak, [2.36, 0.045, 0.82], [0, 0.735, 0], undefined, 0.014);
  for (const side of [-1, 1]) {
    box(desk, look.graphite, [0.05, 0.7, 0.68], [side * 1.1, 0.36, 0], undefined, 0.01);
    box(desk, look.graphite, [0.09, 0.025, 0.76], [side * 1.1, 0.013, 0], undefined, 0.008);
  }
  box(desk, look.graphite, [2.1, 0.28, 0.02], [0, 0.55, -0.36], undefined, 0.005);
  box(desk, look.trim, [1.02, 0.006, 0.38], [0.04, 0.761, 0.17], undefined, 0.002);
  box(desk, look.black, [0.46, 0.022, 0.15], [-0.03, 0.774, 0.2], [0.05, 0, 0], 0.008);
  for (let row = 0; row < 4; row++) for (let key = 0; key < 13; key++) box(desk, key === 12 && row === 1 ? look.cushion : look.graphite, [0.026, 0.012, 0.026], [-0.238 + key * 0.0345, 0.7895 - row * 0.0016, 0.148 + row * 0.0325], [0.05, 0, 0], 0);
  add(desk, loft([[0, 0.03, 0.048], [0.015, 0.031, 0.05], [0.032, 0.018, 0.03]], { around: 16 }), look.black, [0.35, 0.764, 0.2]);
  // Coffee mug, notebook, evidence phone on a stand.
  rod(desk, look.cushion, 0.04, 0.036, 0.095, [0.62, 0.807, 0.13]);
  add(desk, new TorusGeometry(0.026, 0.006, 8, 18), look.cushion, [0.665, 0.807, 0.13]);
  box(desk, look.trim, [0.2, 0.018, 0.27], [-0.62, 0.768, 0.2], [0, 0.2, 0], 0.004);
  box(desk, look.paper, [0.185, 0.012, 0.255], [-0.62, 0.777, 0.2], [0, 0.2, 0], 0);
  rod(desk, look.orange, 0.005, 0.005, 0.15, [-0.56, 0.79, 0.21], [HALF, 0, 0.5], 8);
  const panel = (width, height, x, y, z, turn, screenMaterial) => {
    const stand = at(desk, x, 0, z, turn);
    box(stand, look.black, [width + 0.024, height + 0.026, 0.026], [0, y, -0.017], undefined, 0.01);
    box(stand, look.graphite, [width * 0.5, height * 0.5, 0.04], [0, y, -0.04], undefined, 0.012);
    box(stand, look.graphite, [0.05, y - 0.78, 0.03], [0, (y + 0.74) / 2 - 0.03, -0.075], undefined, 0.006);
    box(stand, look.graphite, [0.24, 0.012, 0.17], [0, 0.764, -0.05], undefined, 0.004);
    const screen = add(stand, new PlaneGeometry(width, height), screenMaterial, [0, y, 0.0005], [0, 0, 0], false);
    screen.userData.keep = true;
    screen.userData.station = 'computer';
    targets.push(screen);
    return screen;
  };
  const liveScreen = (width, height) => {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 8;
    return { canvas, texture, draw: canvas.getContext('2d'), material: new MeshBasicMaterial({ map: texture, toneMapped: false }) };
  };
  const main = liveScreen(1920, 1080);
  const logs = liveScreen(640, 360);
  const chart = liveScreen(640, 360);
  panel(SCREEN.width, SCREEN.height, 0, SCREEN.y, SCREEN.z + 2.78, 0, main.material);
  panel(0.6, 0.3375, -0.79, 1.15, 0.02, 0.46, logs.material);
  panel(0.6, 0.3375, 0.79, 1.15, 0.02, -0.46, chart.material);
  // Light strip behind the desk, desk shelf and neon sign.
  box(backWall, look.orange, [2.2, 0.018, 0.012], [0, 0.83, 0.02], undefined, 0);
  wash(walls.back, '#ff6a35', [4.4, 2], [0, 1.0, -3.235], 0.5);
  add(backWall, new PlaneGeometry(1.9, 0.475), new MeshBasicMaterial({ map: neonSign(), transparent: true, toneMapped: false, depthWrite: false }), [0, 2.16, 0.03], [0, 0, 0], false).userData.keep = true;
  wash(walls.back, '#ff6a35', [3.6, 1.6], [0, 2.16, -3.23], 0.36);

  const chair = at(live, STATIONS.computer.seat[0], 0, STATIONS.computer.seat[1], Math.PI - 0.5);
  const chairBody = at(chair, 0, 0, 0);
  add(chairBody, loft([[0.4, 0.2, 0.19, 0, 0.01], [0.415, 0.245, 0.235, 0, 0.01], [0.45, 0.25, 0.24, 0, 0.01], [0.468, 0.2, 0.2, 0, 0.01]], { square: 3.4 }), look.black);
  add(chairBody, loft([[0.5, 0.17, 0.03, 0, -0.232], [0.56, 0.215, 0.04, 0, -0.238], [0.8, 0.225, 0.035, 0, -0.252], [1.06, 0.2, 0.034, 0, -0.29], [1.13, 0.13, 0.024, 0, -0.305]], { square: 3.2 }), look.black);
  add(chairBody, loft([[1.13, 0.1, 0.02, 0, -0.3], [1.18, 0.145, 0.038, 0, -0.29], [1.27, 0.14, 0.036, 0, -0.29], [1.31, 0.08, 0.02, 0, -0.295]], { square: 2.8 }), look.cushion);
  box(chairBody, look.graphite, [0.05, 0.34, 0.03], [0, 0.52, -0.285], [0.08, 0, 0]);
  for (const side of [-1, 1]) {
    box(chairBody, look.graphite, [0.03, 0.24, 0.05], [side * 0.275, 0.53, -0.04]);
    box(chairBody, look.black, [0.075, 0.03, 0.26], [side * 0.28, 0.655, 0], undefined, 0.014);
  }
  rod(chairBody, look.steel, 0.028, 0.028, 0.3, [0, 0.25, 0]);
  for (let i = 0; i < 5; i++) {
    const leg = at(chairBody, 0, 0, 0, (i / 5) * Math.PI * 2);
    box(leg, look.graphite, [0.045, 0.03, 0.29], [0, 0.095, 0.15], [0.12, 0, 0]);
    add(leg, new SphereGeometry(0.032, 12, 10), look.black, [0, 0.034, 0.285]);
  }
  bake(chairBody);

  // ---- PC tower, server rack, evidence safe
  const tower = at(furniture, 1.37, 0, -2.94);
  box(tower, look.black, [0.23, 0.5, 0.48], [0, 0.26, 0], undefined, 0.012);
  box(tower, look.glass, [0.004, 0.42, 0.4], [-0.117, 0.26, 0], undefined, 0);
  for (const y of [0.13, 0.27, 0.41]) add(tower, new TorusGeometry(0.052, 0.006, 8, 28), y === 0.27 ? look.teal : look.orange, [0, y, 0.243]);

  const rack = at(walls.back, -3.4, 0, -2.86);
  box(rack, look.black, [0.66, 1.95, 0.66], [0, 0.985, 0], undefined, 0.012);
  const rackLights = [];
  const random = randomizer(3);
  for (let unit = 0; unit < 9; unit++) {
    const y = 0.24 + unit * 0.19;
    box(rack, unit % 3 === 2 ? look.graphite : look.trim, [0.56, 0.165, 0.02], [0, y, 0.336], undefined, 0.004);
    if (unit % 3 !== 2) for (let bay = 0; bay < 5; bay++) box(rack, look.graphite, [0.075, 0.13, 0.012], [-0.2 + bay * 0.086, y, 0.35], undefined, 0.003);
    else for (let vent = 0; vent < 12; vent++) box(rack, look.trim, [0.022, 0.1, 0.006], [-0.21 + vent * 0.038, y, 0.348], undefined, 0);
    for (let led = 0; led < 2; led++) {
      const light = add(rack, new CircleGeometry(0.008, 10), [look.green, look.teal, look.orange][Math.floor(random() * 3)], [0.236 + led * 0.024, y + 0.045, 0.3585], [0, 0, 0], false);
      light.userData.keep = true;
      light.userData.rate = 1.5 + random() * 6;
      rackLights.push(light);
    }
  }
  wash(walls.back, '#4fe0c8', [1.5, 2.6], [-3.4, 1.05, -3.235], 0.3);

  const safe = at(furniture, -2.2, 0, -2.9);
  box(safe, look.graphite, [0.68, 0.86, 0.58], [0, 0.44, 0], undefined, 0.02);
  box(safe, look.trim, [0.58, 0.74, 0.02], [0, 0.45, 0.292], undefined, 0.01);
  rod(safe, look.steel, 0.055, 0.06, 0.04, [0.1, 0.5, 0.315], [HALF, 0, 0], 24);
  for (let spoke = 0; spoke < 3; spoke++) box(safe, look.steel, [0.17, 0.014, 0.014], [0.1, 0.5, 0.345], [0, 0, spoke * Math.PI / 3], 0.005);
  box(safe, look.yellow, [0.26, 0.08, 0.004], [-0.1, 0.72, 0.304], undefined, 0);
  const plant = (parent, x, y, z, scale, seed) => {
    const pot = at(parent, x, y, z);
    pot.scale.setScalar(scale);
    const choose = randomizer(seed);
    rod(pot, look.clay, 0.13, 0.095, 0.2, [0, 0.1, 0]);
    rod(pot, look.walnut, 0.118, 0.118, 0.01, [0, 0.198, 0]);
    for (let i = 0; i < 15; i++) {
      const stem = at(pot, 0, 0.2, 0, i * 2.4);
      const tilt = 0.18 + choose() * 0.75;
      const length = 0.3 + choose() * 0.32;
      const leaf = add(stem, loft([[0, 0.006, 0.004], [length * 0.3, 0.03, 0.006, 0, 0.012], [length * 0.65, 0.036, 0.006, 0, 0.05], [length, 0.003, 0.003, 0, 0.13]], { around: 8, between: 4 }), choose() > 0.4 ? look.leaf : look.leafDark, [0, 0, 0], [tilt, 0, 0]);
      leaf.rotation.order = 'YXZ';
    }
  };
  plant(furniture, -2.2, 0.87, -2.92, 0.95, 21);

  // ---- Window and low shelf
  const windowFrame = at(backWall, 2.6, 1.72, 0.02);
  add(windowFrame, new PlaneGeometry(1.8, 1.26), new MeshBasicMaterial({ map: cityNight(), toneMapped: false }), [0, 0, 0], [0, 0, 0], false);
  for (const [w, h, x, y] of [[1.92, 0.07, 0, 0.65], [1.92, 0.07, 0, -0.65], [0.07, 1.36, -0.93, 0], [0.07, 1.36, 0.93, 0], [0.035, 1.26, 0, 0]]) box(windowFrame, look.trim, [w, h, 0.06], [x, y, 0.015], undefined, 0.008);
  box(windowFrame, look.trim, [2.06, 0.04, 0.16], [0, -0.7, 0.06]);
  const books = (parent, width, y, z, seed, turn = false) => {
    const choose = randomizer(seed);
    const shades = [look.cushion, look.couch, look.paper, look.blueTool, look.trim, look.yellow, look.clay, look.leafDark, look.white];
    let x = -width / 2;
    while (x < width / 2 - 0.05) {
      const thick = 0.022 + choose() * 0.03;
      if (choose() > 0.9) { x += 0.09; continue; }
      const tall = 0.19 + choose() * 0.08;
      box(parent, shades[Math.floor(choose() * shades.length)], turn ? [0.16, tall, thick] : [thick, tall, 0.16], turn ? [z, y + tall / 2, x + thick / 2] : [x + thick / 2, y + tall / 2, z], undefined, 0.003);
      x += thick + 0.003;
    }
  };
  const low = at(furniture, 2.6, 0, -3.0);
  box(low, look.walnut, [1.7, 0.035, 0.38], [0, 0.73, 0]);
  box(low, look.walnut, [1.66, 0.03, 0.36], [0, 0.07, 0]);
  box(low, look.walnut, [1.6, 0.025, 0.34], [0, 0.4, 0]);
  for (const x of [-0.82, 0, 0.82]) box(low, look.walnut, [0.03, 0.7, 0.36], [x, 0.37, 0]);
  [[-0.41, 0.415, 8], [0.41, 0.415, 9], [-0.41, 0.085, 10], [0.41, 0.085, 12]].forEach(([x, y, seed]) => books(at(low, x, 0, 0), 0.72, y, 0.02, seed));
  plant(low, 0.62, 0.745, 0, 0.62, 77);
  // A small globe.
  rod(low, look.walnut, 0.05, 0.07, 0.03, [-0.55, 0.762, 0]);
  add(low, new SphereGeometry(0.095, 24, 18), look.blueTool, [-0.55, 0.9, 0]);
  add(low, new TorusGeometry(0.108, 0.006, 8, 30), look.yellow, [-0.55, 0.9, 0], [0, 0, 0.4]);

  // ---- Couch, credentials, rug, table, floor lamp
  const couch = at(furniture, -3.5, 0, 0.45, HALF);
  box(couch, look.couchDark, [2.08, 0.24, 0.86], [0, 0.2, 0], undefined, 0.05);
  for (const side of [-1, 1]) {
    box(couch, look.couch, [0.92, 0.17, 0.7], [side * 0.465, 0.375, 0.07], undefined, 0.06);
    box(couch, look.couch, [0.92, 0.46, 0.2], [side * 0.465, 0.62, -0.28], [-0.14, 0, 0], 0.08);
    box(couch, look.couchDark, [0.17, 0.5, 0.86], [side * 1.0, 0.36, 0], undefined, 0.07);
    for (const z of [-0.34, 0.34]) rod(couch, look.walnut, 0.022, 0.016, 0.1, [side * 0.92, 0.05, z]);
  }
  box(couch, look.cushion, [0.36, 0.36, 0.13], [-0.72, 0.6, -0.08], [-0.3, 0.3, 0.1], 0.06);
  box(couch, look.paper, [0.36, 0.36, 0.13], [0.76, 0.6, -0.08], [-0.3, -0.25, -0.08], 0.06);
  credentials.slice(0, 11).forEach((item, index) => {
    const [row, column, count] = index < 4 ? [0, index, 4] : index < 8 ? [1, index - 4, 4] : [2, index - 8, 3];
    const frame = at(leftWall, (column - (count - 1) / 2) * 0.5 - 0.45, 2.42 - row * 0.42, 0.02);
    box(frame, index % 3 === 1 ? look.oak : look.black, [0.44, 0.34, 0.03], [0, 0, 0], undefined, 0.006);
    const print = add(frame, new PlaneGeometry(0.4, 0.3), matte('#ffffff', 0.7, { map: certificate(item), emissive: '#ffffff', emissiveIntensity: 0.18 }), [0, 0, 0.0165], [0, 0, 0], false);
    print.material.emissiveMap = print.material.map;
    print.userData.keep = true;
    print.userData.station = 'credentials';
    targets.push(print);
  });
  const rug = add(furniture, new CircleGeometry(1.5, 56), matte('#5a3a35', 1), [-1.55, 0.004, 0.5], [-HALF, 0, 0], false);
  rug.scale.x = 0.95;
  for (const [inner, color] of [[1.38, '#e0683f'], [1.14, '#e8d6b8'], [0.7, '#3d6470']]) add(furniture, new TorusGeometry(inner, 0.018, 4, 64), matte(color, 1), [-1.55, 0.002, 0.5], [-HALF, 0, 0], false).scale.set(0.95, 1, 0.3);
  const table = at(furniture, -1.87, 0, 0.475);
  box(table, look.walnut, [0.6, 0.035, 0.82], [0, 0.39, 0], undefined, 0.016);
  for (const x of [-1, 1]) for (const z of [-1, 1]) rod(table, look.black, 0.014, 0.011, 0.38, [x * 0.24, 0.19, z * 0.34]);
  box(table, look.paper, [0.2, 0.02, 0.27], [-0.05, 0.418, -0.18], [0, 0.35, 0], 0.003);
  box(table, look.cushion, [0.19, 0.02, 0.26], [-0.045, 0.438, -0.175], [0, 0.1, 0], 0.003);
  rod(table, look.white, 0.038, 0.032, 0.08, [0.1, 0.447, 0.18]);

  const lamp = at(furniture, -3.6, 0, 2.05);
  rod(lamp, look.black, 0.15, 0.16, 0.025, [0, 0.013, 0], undefined, 32);
  rod(lamp, look.black, 0.012, 0.012, 1.5, [0, 0.76, 0], undefined, 12);
  const shade = add(live, new CylinderGeometry(0.15, 0.22, 0.28, 36, 1, true), matte('#f6dfb8', 0.9, { side: DoubleSide, emissive: '#ffb35c', emissiveIntensity: 0.9 }), [-3.6, 1.6, 2.05], [0, 0, 0], false);
  shade.userData.station = 'lights';
  targets.push(shade);
  const lampGlow = glow(live, '#ffb768', 1.7, [-3.6, 1.6, 2.05], 0.42);

  // ---- Forensic workbench and case board
  const bench = at(furniture, 3.64, 0, -0.9, -HALF);
  box(bench, look.oak, [2.2, 0.05, 0.7], [0, 0.89, 0], undefined, 0.014);
  for (const x of [-0.98, 0.98]) for (const z of [-0.27, 0.27]) box(bench, look.graphite, [0.05, 0.87, 0.05], [x, 0.435, z]);
  box(bench, look.graphite, [2.0, 0.03, 0.55], [0, 0.22, 0]);
  for (const [x, w, h, material] of [[-0.68, 0.46, 0.3, look.blueTool], [-0.12, 0.42, 0.24, look.trim], [0.5, 0.56, 0.34, look.couchDark]]) {
    box(bench, material, [w, h, 0.4], [x, 0.236 + h / 2, 0], undefined, 0.02);
    box(bench, look.paper, [w * 0.45, 0.07, 0.004], [x, 0.236 + h * 0.6, 0.202], undefined, 0);
  }
  box(bench, matte('#2c6e5c', 0.95), [0.78, 0.008, 0.46], [-0.1, 0.919, 0.04], undefined, 0.003);
  // Evidence phone, cable, write blocker, drive.
  box(bench, look.black, [0.085, 0.011, 0.175], [-0.27, 0.929, 0.08], [0, 0.18, 0], 0.005);
  add(bench, new PlaneGeometry(0.075, 0.16), lit('#7fd8ff'), [-0.27, 0.9352, 0.08], [-HALF, 0, 0.18], false);
  add(bench, new TorusGeometry(0.11, 0.004, 6, 24, Math.PI), look.white, [-0.13, 0.928, 0.0], [HALF, 0, 0.2]);
  box(bench, look.yellow, [0.17, 0.045, 0.12], [0.07, 0.947, 0.02], [0, -0.1, 0], 0.008);
  for (let i = 0; i < 3; i++) add(bench, new SphereGeometry(0.0055, 8, 6), i ? look.green : look.red, [0.02 + i * 0.022, 0.971, 0.065]);
  box(bench, look.steel, [0.1, 0.022, 0.145], [0.24, 0.934, 0.06], [0, 0.12, 0], 0.005);
  // Microscope.
  const scope = at(bench, 0.62, 0.915, -0.02, 0.35);
  box(scope, look.white, [0.17, 0.03, 0.22], [0, 0.015, 0], undefined, 0.012);
  box(scope, look.white, [0.05, 0.3, 0.05], [0, 0.17, -0.075], [0.12, 0, 0], 0.016);
  box(scope, look.black, [0.13, 0.012, 0.13], [0, 0.12, 0.02], undefined, 0.004);
  rod(scope, look.white, 0.026, 0.03, 0.17, [0, 0.285, 0.005], [0.42, 0, 0]);
  rod(scope, look.black, 0.018, 0.018, 0.07, [0, 0.38, 0.052], [0.42, 0, 0]);
  rod(scope, look.steel, 0.01, 0.014, 0.06, [0, 0.18, 0.012]);
  // Evidence bags and a task lamp.
  for (const [x, turn] of [[-0.86, 0.2], [-0.74, -0.15]]) {
    box(bench, look.glass, [0.17, 0.02, 0.23], [x, 0.927, 0.12], [0, turn, 0], 0.006);
    box(bench, look.red, [0.17, 0.004, 0.032], [x, 0.94, 0.045], [0, turn, 0], 0);
    box(bench, look.steel, [0.05, 0.012, 0.085], [x, 0.928, 0.14], [0, turn + 0.4, 0], 0.003);
  }
  rod(bench, look.black, 0.06, 0.065, 0.02, [-0.62, 0.925, -0.22]);
  rod(bench, look.black, 0.008, 0.008, 0.36, [-0.62, 1.1, -0.22], [0.1, 0, 0], 8);
  rod(bench, look.black, 0.008, 0.008, 0.32, [-0.55, 1.29, -0.09], [0.95, 0, -0.45], 8);
  add(bench, new ConeGeometry(0.07, 0.1, 24, 1, true), matte('#e0683f', 0.6, { side: DoubleSide }), [-0.48, 1.34, 0.05], [-0.25, 0, 0.2]);
  glow(furniture, '#ffdca8', 0.34, [3.58, 1.29, -1.36], 0.7);
  const board = at(rightWall, -0.9, 1.78, 0.03);
  box(board, look.oak, [2.06, 1.26, 0.04], [0, 0, 0], undefined, 0.01);
  const corkMap = caseBoard(projects);
  const cork = add(board, new PlaneGeometry(1.96, 1.18), matte('#ffffff', 0.95, { map: corkMap, emissive: '#ffffff', emissiveMap: corkMap, emissiveIntensity: 0.16 }), [0, 0, 0.0215], [0, 0, 0], false);
  cork.userData.keep = true;
  cork.userData.station = 'cases';
  targets.push(cork);

  // ---- Tall bookcase
  const bookcase = at(walls.right, 3.82, 0, 1.8);
  box(bookcase, look.walnut, [0.36, 0.04, 1.8], [0, 2.1, 0]);
  box(bookcase, look.walnut, [0.02, 2.1, 1.8], [0.165, 1.05, 0], undefined, 0);
  for (const z of [-0.89, 0, 0.89]) box(bookcase, look.walnut, [0.36, 2.1, 0.03], [0, 1.05, z]);
  for (let level = 0; level < 5; level++) {
    const y = 0.06 + level * 0.41;
    box(bookcase, look.walnut, [0.34, 0.025, 1.76], [0, y, 0]);
    for (const z of [-0.44, 0.44]) if ((level + (z > 0 ? 1 : 0)) % 4 !== 3) books(at(bookcase, 0, 0, z), 0.78, y + 0.0125, -0.05, 40 + level * 2 + (z > 0 ? 1 : 0), true);
  }
  box(bookcase, look.blueTool, [0.18, 0.2, 0.26], [-0.04, 1.4, -0.44], [0, 0.2, 0], 0.02);
  // A trophy from competition days.
  const trophy = at(bookcase, -0.05, 0.9025, 0.44);
  box(trophy, look.trim, [0.1, 0.05, 0.1], [0, 0.025, 0]);
  add(trophy, loft([[0.05, 0.03, 0.03], [0.08, 0.01, 0.01], [0.12, 0.014, 0.014], [0.17, 0.05, 0.05], [0.24, 0.058, 0.058]], { square: 2 }), matte('#e3ae3f', 0.25, { metalness: 0.9 }));

  // ---- Front wall: door and coffee corner
  const door = at(frontWall, -1.2, 0, 0.02);
  box(door, look.trim, [1.06, 2.2, 0.05], [0, 1.1, 0]);
  box(door, look.walnut, [0.92, 2.08, 0.06], [0, 1.05, 0.01]);
  for (const y of [0.55, 1.5]) box(door, look.oak, [0.66, 0.72, 0.02], [0, y, 0.035]);
  add(door, new SphereGeometry(0.035, 16, 12), look.steel, [0.38, 1.02, 0.075]);
  const coffee = at(furniture, -1.8, 0, 3.0, Math.PI);
  box(coffee, look.panel, [1.36, 0.82, 0.42], [0, 0.42, 0]);
  box(coffee, look.oak, [1.4, 0.035, 0.46], [0, 0.845, 0]);
  for (const x of [-0.34, 0.34]) { box(coffee, look.wall, [0.62, 0.7, 0.015], [x, 0.43, 0.215], undefined, 0.006); box(coffee, look.steel, [0.14, 0.012, 0.02], [x, 0.7, 0.23], undefined, 0.004); }
  box(coffee, look.black, [0.24, 0.34, 0.28], [-0.38, 1.03, 0], undefined, 0.02);
  box(coffee, look.steel, [0.2, 0.02, 0.16], [-0.38, 0.88, 0.05]);
  for (const x of [0.05, 0.17, 0.29]) rod(coffee, [look.cushion, look.white, look.couch][Math.round((x - 0.05) / 0.12)], 0.038, 0.034, 0.09, [x, 0.91, 0.03]);

  // ---- The dog, asleep
  const bed = at(live, 2.7, 0, 2.2, 2.5);
  add(bed, new TorusGeometry(0.29, 0.085, 14, 40), look.couchDark, [0, 0.085, 0], [HALF, 0, 0]).scale.set(1.08, 0.95, 1);
  add(bed, new CylinderGeometry(0.28, 0.28, 0.07, 36), look.paper, [0, 0.045, 0]);
  const fawn = matte('#c99a68', 0.95);
  const mask = matte('#2b2220', 0.9);
  const dog = at(bed, 0, 0.09, 0);
  const dogBody = add(dog, loft([[-0.2, 0.03, 0.03, 0, 0.05], [-0.16, 0.085, 0.075, 0, 0.025], [-0.06, 0.105, 0.09, 0, -0.03], [0.05, 0.1, 0.088, 0, -0.035], [0.14, 0.08, 0.075, 0, 0], [0.19, 0.045, 0.045, 0, 0.03]], { around: 24, square: 2 }), fawn, [-0.02, 0.07, -0.03], [0, HALF, -HALF]);
  const dogHead = at(dog, 0.155, 0.075, 0.075, 0.5);
  add(dogHead, new SphereGeometry(0.076, 22, 16), fawn).scale.set(1, 0.9, 1);
  add(dogHead, new SphereGeometry(0.045, 18, 12), mask, [0.052, -0.016, 0.02]).scale.set(0.85, 0.75, 1.1);
  add(dogHead, new SphereGeometry(0.011, 10, 8), look.black, [0.09, 0, 0.022]);
  for (const side of [-1, 1]) {
    add(dogHead, new ConeGeometry(0.03, 0.05, 12), mask, [-0.005, 0.045, side * 0.055 + 0.005], [side * 2.2, 0, 0.3]);
    add(dogHead, new CapsuleGeometry(0.003, 0.016, 4, 8), look.black, [0.055, 0.02, side * 0.032 + 0.012], [0, 0, 0.9]);
  }
  add(dog, new CapsuleGeometry(0.026, 0.1, 6, 12), fawn, [0.13, 0.02, -0.06], [HALF, 0, 1.2]);
  add(dog, new TorusGeometry(0.075, 0.014, 8, 20, 2.4), fawn, [-0.17, 0.03, 0.06], [HALF, 0, 1.6]);
  dog.traverse(item => { if (item.isMesh) item.castShadow = true; });

  bake(furniture);
  Object.values(walls).forEach(bake);

  // ---- Light
  const sky = new HemisphereLight('#a9bce8', '#5a4030', 1.35);
  const key = new DirectionalLight('#ffe6c7', 2.1);
  key.position.set(3.4, 7.5, 5.2);
  key.target.position.set(-0.4, 0, -0.6);
  key.castShadow = true;
  key.shadow.mapSize.setScalar(detailed ? 2048 : 1024);
  Object.assign(key.shadow.camera, { left: -5.6, right: 5.6, top: 5.2, bottom: -5.2, near: 1, far: 17 });
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.022;
  key.shadow.radius = 5;
  const bulb = (color, power, reach, position) => {
    const light = new PointLight(color, power, reach, 1.8);
    light.position.set(...position);
    root.add(light);
    return light;
  };
  root.add(sky, key, key.target);
  bulb('#9cc8ff', 2.2, 3.2, [0, 1.25, -2.35]);
  bulb('#ff6a35', 3.4, 4.2, [0, 1.5, -3.0]);
  const lampLight = bulb('#ffb768', 7, 6, [-3.45, 1.62, 1.95]);
  if (detailed) {
    bulb('#ffd9a3', 1.6, 2.4, [3.5, 1.35, -1.3]);
    bulb('#4fe0c8', 1.1, 2.6, [-3.3, 1.2, -2.2]);
  }

  // ---- Side screens
  const hex = randomizer(97);
  const lines = [];
  const logLine = () => {
    const digest = Array.from({ length: 14 }, () => Math.floor(hex() * 16).toString(16)).join('');
    const kind = Math.floor(hex() * 5);
    return [['#8fe3a8', `ok   sha256 ${digest}  verified`], ['#9fb3c8', `read Manifest.db  ${Math.floor(hex() * 900)} rows`], ['#9fb3c8', `parse knowledgeC.db  app usage`], ['#ffb38f', `flag 02:${String(Math.floor(hex() * 60)).padStart(2, '0')}  location gap`], ['#8fd6ff', `map  ${(29 + hex()).toFixed(4)}, -95.${Math.floor(hex() * 9999)}`]][kind];
  };
  for (let i = 0; i < 13; i++) lines.push(logLine());
  function drawLogs() {
    const { draw, texture } = logs;
    draw.fillStyle = '#0a0f14';
    draw.fillRect(0, 0, 640, 360);
    draw.fillStyle = '#18222c';
    draw.fillRect(0, 0, 640, 30);
    draw.font = '500 17px "DM Mono", Consolas, monospace';
    draw.fillStyle = '#8c9bab';
    draw.fillText('extraction — live log', 14, 21);
    lines.forEach(([color, text], index) => { draw.fillStyle = color; draw.fillText(text, 14, 56 + index * 24); });
    texture.needsUpdate = true;
  }
  function drawChart(time) {
    const { draw, texture } = chart;
    draw.fillStyle = '#0d1118';
    draw.fillRect(0, 0, 640, 360);
    draw.font = '500 17px "DM Mono", Consolas, monospace';
    draw.fillStyle = '#8c9bab';
    draw.fillText('timeline', 18, 30);
    const bars = randomizer(19);
    for (let i = 0; i < 44; i++) {
      const tall = 14 + bars() * 84 * (0.5 + 0.5 * Math.sin(i * 0.4));
      draw.fillStyle = i === 31 ? '#ff7045' : '#2f6f86';
      draw.fillRect(18 + i * 13.8, 148 - tall, 9, tall);
    }
    const nodes = [[120, 260], [220, 205], [330, 285], [435, 215], [545, 270], [330, 215]];
    draw.strokeStyle = '#3a4c60';
    draw.lineWidth = 2;
    for (const [a, b] of [[0, 1], [1, 5], [5, 2], [5, 3], [3, 4], [2, 4], [0, 2]]) {
      draw.beginPath(); draw.moveTo(...nodes[a]); draw.lineTo(...nodes[b]); draw.stroke();
    }
    nodes.forEach(([x, y], index) => {
      const beat = index === Math.floor(time * 0.8) % nodes.length;
      draw.fillStyle = beat ? '#ff7045' : '#4fe0c8';
      draw.beginPath(); draw.arc(x, y, beat ? 13 : 9, 0, 7); draw.fill();
    });
    texture.needsUpdate = true;
  }
  drawLogs();
  drawChart(0);

  let nextScreens = 0;
  let lightsOn = true;
  let brightness = 1;
  return {
    root, targets, chair, main,
    get lightsOn() { return lightsOn; },
    toggleLights() { lightsOn = !lightsOn; },
    // Hides whatever hangs on a wall that the camera is behind.
    showFrom({ x, z }) {
      walls.back.visible = z > -ROOM.z;
      walls.front.visible = z < ROOM.z;
      walls.left.visible = x > -ROOM.x;
      walls.right.visible = x < ROOM.x;
    },
    update(dt, time, calm) {
      brightness += ((lightsOn ? 1 : 0) - brightness) * Math.min(1, dt * (calm ? 60 : 6));
      key.intensity = 0.28 + brightness * 1.82;
      sky.intensity = 0.42 + brightness * 0.93;
      lampLight.intensity = brightness * 7;
      lampGlow.material.opacity = brightness * 0.42;
      shade.material.emissiveIntensity = brightness * 0.9;
      dogBody.scale.x = 1 + Math.sin(time * 1.5) * 0.03;
      if (calm) return;
      for (const light of rackLights) light.visible = Math.sin(time * light.userData.rate) > -0.5;
      if (time < nextScreens) return;
      nextScreens = time + 0.45;
      lines.shift();
      lines.push(logLine());
      drawLogs();
      drawChart(time);
    },
  };
}
