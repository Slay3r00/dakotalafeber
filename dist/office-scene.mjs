// Runs the office: the camera, the walking and sitting, and what a click on the room means.
import {
  ACESFilmicToneMapping, Color, ConeGeometry, Mesh, MeshBasicMaterial, PCFShadowMap, PerspectiveCamera, PMREMGenerator,
  Raycaster, RoomEnvironment, Scene, TorusGeometry, Vector2, Vector3, WebGLRenderer,
} from './vendor/three.mjs?v=2745d9ff';
import { STATIONS, clamp, damp, fillDistance, findPath, mix, nearestStation, placeAt, promptFor, smooth, step, turnBetween } from './office-core.mjs?v=6675aad3';
import { createFigure } from './office-figure.mjs?v=3a13b839';
import { SCREEN, createRoom } from './office-room.mjs?v=e86de8fd';

const SPEED = 1.75;
const DOOR = [1.2, 2.75];
const ENTRY = [0.85, 0.75];
const AT_DESK = [0, -2.13];
const FEET = { computer: 0.34, couch: 0.47 };
const MOVES = { ArrowUp: [0, 1], KeyW: [0, 1], ArrowDown: [0, -1], KeyS: [0, -1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] };

export async function createOffice({ canvas, content, calm, paint, onChange, onUse, onOpen, onLost }) {
  const detailed = matchMedia('(pointer: fine)').matches;
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  const scene = new Scene();
  scene.background = new Color('#0e121b');
  const generator = new PMREMGenerator(renderer);
  scene.environment = generator.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.28;
  generator.dispose();
  const camera = new PerspectiveCamera(35, 1, 0.08, 60);
  const room = createRoom({ ...content, detailed });
  const figure = createFigure();
  scene.add(room.root, figure.root);

  // A ring where he is heading, and an arrow over the chair until the computer has been used once.
  const accent = new MeshBasicMaterial({ color: '#ff7a4d', transparent: true, toneMapped: false });
  const ring = new Mesh(new TorusGeometry(0.17, 0.014, 6, 40), accent);
  ring.rotation.x = -Math.PI / 2;
  ring.visible = false;
  const arrow = new Mesh(new ConeGeometry(0.1, 0.2, 4), new MeshBasicMaterial({ color: '#ff7a4d', toneMapped: false }));
  arrow.rotation.x = Math.PI;
  scene.add(ring, arrow);

  // ---- What he is doing
  const at = { x: DOOR[0], z: DOOR[1], heading: Math.PI, cycle: 0, state: 'standing', feet: null };
  let posture = 'up';
  let queue = [];
  let time = 0;
  let speed = 0;
  const held = new Set();

  const once = run => ({ tick: () => { run(); return true; } });
  // Reads the current situation when its turn comes, then replaces itself with the steps it returns.
  const plan = (make, solid = false) => ({ make, solid });
  const over = (seconds, apply) => {
    let progress = 0;
    return { solid: true, tick: dt => { progress = Math.min(1, progress + dt / seconds); apply(smooth(progress)); return progress === 1; } };
  };
  const face = (angle, solid = false) => ({ solid, tick: dt => {
    const left = turnBetween(at.heading, angle);
    at.heading += clamp(left, -7 * dt, 7 * dt);
    at.state = 'standing';
    return Math.abs(left) < 0.04;
  } });
  const travel = (distance, forward = 1) => { at.state = 'walking'; at.cycle += (forward * distance) / figure.cycleLength; };
  const walk = to => plan(() => {
    const path = findPath([at.x, at.z], to);
    const end = path.at(-1);
    if (!end) return [];
    ring.position.set(end[0], 0.02, end[1]);
    ring.visible = true;
    return [{ tick: dt => {
      if (!path.length) { ring.visible = false; return true; }
      const [dx, dz] = [path[0][0] - at.x, path[0][1] - at.z];
      const distance = Math.hypot(dx, dz);
      speed = damp(speed, path.length === 1 && distance < 0.35 ? SPEED * 0.6 : SPEED, 8, dt);
      const moved = Math.min(distance, speed * dt);
      if (distance > 0.001) {
        at.x += (dx / distance) * moved;
        at.z += (dz / distance) * moved;
        at.heading += turnBetween(at.heading, Math.atan2(dx, dz)) * (1 - Math.exp(-11 * dt));
      }
      travel(moved);
      if (distance - moved < 0.005) path.shift();
      return false;
    } }];
  });
  const glide = ([x, z], pace = 1) => plan(() => {
    const from = { x: at.x, z: at.z };
    const distance = Math.hypot(x - from.x, z - from.z);
    const forward = Math.sign((x - from.x) * Math.sin(at.heading) + (z - from.z) * Math.cos(at.heading)) || 1;
    let before = 0;
    return [over(Math.max(0.2, distance / pace), t => { at.x = mix(from.x, x, t); at.z = mix(from.z, z, t); travel((t - before) * distance, forward); before = t; })];
  }, true);
  const swivel = (angle, [x, z]) => plan(() => {
    const from = { x: at.x, z: at.z, heading: at.heading };
    const turn = turnBetween(at.heading, angle);
    return [over(0.85, t => {
      at.heading = from.heading + turn * t;
      at.x = mix(from.x, x, t);
      at.z = mix(from.z, z, t);
      placeChair();
    })];
  }, true);
  const placeChair = () => { room.chair.position.set(at.x, 0, at.z); room.chair.rotation.y = at.heading; };
  const footing = name => {
    const { seat, seatFace, face: angle } = STATIONS[name];
    const out = name === 'computer' ? angle : seatFace;
    return [seat[0] + Math.sin(out) * FEET[name], seat[1] + Math.cos(out) * FEET[name]];
  };
  const lower = (name, down) => plan(() => {
    const { seat } = STATIONS[name];
    const feet = footing(name);
    const [from, to] = down ? [feet, seat] : [seat, feet];
    return [over(0.8, t => {
      at.x = mix(from[0], to[0], t);
      at.z = mix(from[1], to[1], t);
      at.feet = Math.hypot(feet[0] - at.x, feet[1] - at.z);
      at.state = down ? (name === 'couch' ? 'lounging' : 'perched') : 'standing';
    }), once(() => { at.feet = null; })];
  }, true);
  const turnChair = angle => plan(() => {
    const from = room.chair.rotation.y;
    const turn = turnBetween(from, angle);
    return [over(0.35, t => { room.chair.rotation.y = from + turn * t; })];
  }, true);
  const settle = (name, next) => ({ solid: true, ...once(() => { posture = next; if (name) at.state = name; }) });
  const rise = plan(() => {
    if (posture === 'up') return [];
    const name = posture === 'chair' ? 'computer' : 'couch';
    const { seat, face: angle, stand } = STATIONS[name];
    return [
      ...(name === 'computer' ? [swivel(angle, seat)] : []),
      once(() => { if (view !== 'room') setView('room'); }),
      lower(name, false), settle('standing', 'up'), glide(stand),
    ].map(task => ({ ...task, solid: true }));
  }, true);
  const sit = name => {
    const { face: angle } = STATIONS[name];
    if (name === 'couch') return [face(angle, true), glide(footing(name)), lower(name, true), settle('lounging', 'couch')];
    return [turnChair(angle), face(angle, true), glide(footing(name)), lower(name, true), once(() => { arrow.visible = false; setView('desk', 1.5); }), swivel(Math.PI, AT_DESK), settle('resting', 'chair')]
      .map(task => ({ ...task, solid: true }));
  };

  // A new request waits for a sit or stand to finish, and replaces everything else.
  function command(...tasks) {
    const kept = [];
    for (const task of queue) { if (!task.solid) break; kept.push(task); }
    queue = [...kept, rise, ...tasks];
    ring.visible = false;
  }
  function go(name) {
    if (posture === (name === 'computer' ? 'chair' : name) && queue.length === 0) return;
    if (view !== 'room' && view !== name) setView('room');
    const { stand, face: angle } = STATIONS[name];
    const arrive = { computer: () => sit(name), couch: () => sit(name), lights: () => [face(angle), once(room.toggleLights)] }[name] || (() => [face(angle), once(() => setView(name))]);
    command(walk(stand), plan(arrive));
  }
  function goTo(x, z) {
    if (view !== 'room') setView('room');
    command(walk([x, z]));
  }

  // ---- Camera
  const orbit = { yaw: 0.5, pitch: 0.62, distance: 11 };
  const eased = { ...orbit, x: 0, z: 0 };
  let view = 'room';
  let blend = null;
  const eye = new Vector3();
  const look = new Vector3();
  const place = { eye: new Vector3(), look: new Vector3() };
  const upright = () => camera.aspect < 1;
  function aim(name) {
    if (name === 'screen') { place.eye.set(0, SCREEN.y, SCREEN.z + fillDistance(SCREEN.width, SCREEN.height, camera.fov, camera.aspect)); place.look.set(0, SCREEN.y, SCREEN.z); }
    else if (name === 'desk') { place.eye.set(upright() ? 0.35 : 0.85, 1.86, upright() ? 0.7 : -0.35); place.look.set(-0.02, 1.08, -2.8); }
    else if (name === 'credentials') { place.eye.set(upright() ? 1.2 : -0.75, 1.72, 0.2); place.look.set(-4, 1.72, 0.42); }
    else if (name === 'cases') { place.eye.set(upright() ? -1.6 : 0.95, 1.95, upright() ? -0.95 : -1.15); place.look.set(4, upright() ? 1.35 : 1.6, upright() ? -0.9 : -0.72); }
    else {
      const flat = Math.cos(eased.pitch) * eased.distance;
      const height = mix(1.12, 0.35, clamp((eased.distance - 5) / 4, 0, 1));
      place.look.set(eased.x, height, eased.z);
      place.eye.set(eased.x + Math.sin(eased.yaw) * flat, height + Math.sin(eased.pitch) * eased.distance, eased.z + Math.cos(eased.yaw) * flat);
    }
  }
  function setView(name, seconds = 1.25, done) {
    view = name;
    blend = { from: { eye: eye.clone(), look: look.clone() }, progress: 0, seconds: calm() ? 0.001 : seconds, done };
  }
  function moveCamera(dt) {
    // The closer the visitor zooms in, the more the camera stays with him.
    const follow = mix(1, upright() ? 0.8 : 0.3, clamp((eased.distance - 5) / 4, 0, 1));
    for (const key of ['yaw', 'pitch', 'distance']) eased[key] = damp(eased[key], orbit[key], 10, dt);
    eased.x = damp(eased.x, at.x * follow, 4, dt);
    eased.z = damp(eased.z, at.z * follow, 4, dt);
    aim(view);
    if (blend) {
      blend.progress = Math.min(1, blend.progress + dt / blend.seconds);
      const amount = smooth(blend.progress);
      eye.lerpVectors(blend.from.eye, place.eye, amount);
      look.lerpVectors(blend.from.look, place.look, amount);
      if (blend.progress === 1) { const { done } = blend; blend = null; done?.(); }
    } else { eye.copy(place.eye); look.copy(place.look); }
    camera.position.copy(eye);
    camera.lookAt(look);
    room.showFrom(eye);
    // On the way into the screen the camera passes through his head, so he and the chair step aside.
    const inside = (view === 'screen' || posture === 'chair') && Math.hypot(eye.x - at.x, eye.z - at.z) < 0.75 && eye.y < 1.75;
    figure.root.visible = room.chair.visible = !inside;
  }

  // ---- One moment of the office
  function tick(dt) {
    time += dt;
    const [side, ahead] = [...held].reduce(([x, y], key) => [x + MOVES[key][0], y + MOVES[key][1]], [0, 0]);
    if ((side || ahead) && view !== 'screen') {
      if (posture !== 'up') { if (!queue.length) command(); } else if (!queue.some(task => task.solid)) {
        queue = [];
        ring.visible = false;
        if (view !== 'room') setView('room');
        const length = Math.hypot(side, ahead);
        const [sin, cos] = [Math.sin(eased.yaw), Math.cos(eased.yaw)];
        const [dx, dz] = [(side * cos - ahead * sin) / length, (-side * sin - ahead * cos) / length];
        speed = damp(speed, SPEED, 8, dt);
        const before = [at.x, at.z];
        [at.x, at.z] = step(before, dx * speed * dt, dz * speed * dt);
        at.heading += turnBetween(at.heading, Math.atan2(dx, dz)) * (1 - Math.exp(-11 * dt));
        const moved = Math.hypot(at.x - before[0], at.z - before[1]);
        if (moved > 0.0005) travel(moved); else at.state = 'standing';
      }
    }
    while (queue[0]?.make) queue.splice(0, 1, ...queue[0].make());
    if (queue[0]) { if (queue[0].tick(dt)) queue.shift(); } else if (!side && !ahead) {
      speed = 0;
      if (posture === 'up') at.state = 'standing';
      else if (posture === 'chair') at.state = view === 'screen' || time % 9 < 5.5 ? 'typing' : 'resting';
    }
    figure.update(dt, calm() && at.state !== 'walking' ? 1 : time, at.state, at.cycle, at.feet);
    figure.root.position.set(at.x, 0, at.z);
    figure.root.rotation.y = at.heading;
    room.update(dt, time, calm());
    accent.opacity = calm() ? 0.9 : 0.65 + Math.sin(time * 7) * 0.3;
    arrow.position.set(0, 1.72 + (calm() ? 0 : Math.sin(time * 3) * 0.04), -1.8);
    arrow.rotation.y = calm() ? 0 : time * 1.4;
    moveCamera(dt);
    announce();
  }

  let reported = '';
  function announce() {
    const walking = queue.length > 0 || held.size > 0;
    const state = { posture, view, busy: walking || Boolean(blend && view !== 'room'), near: posture === 'up' ? nearestStation([at.x, at.z]) : null, lights: room.lightsOn };
    const text = JSON.stringify(state);
    if (text === reported) return;
    reported = text;
    onChange(state, promptFor(state));
  }
  function act() {
    const state = JSON.parse(reported || '{}');
    const prompt = promptFor(state);
    if (!prompt) return;
    if (prompt.action === 'use') setView('screen', 1.7, onUse);
    else if (prompt.action === 'rise') command();
    else if (prompt.action === 'lights') room.toggleLights();
    else if (prompt.action === 'open') onOpen(state.near === 'cases' ? 'work' : 'credentials');
    else go(state.near);
  }

  // ---- Pointer and keyboard
  const ray = new Raycaster();
  const spot = new Vector2();
  function pick(event) {
    const { left, top, width, height } = canvas.getBoundingClientRect();
    spot.set(((event.clientX - left) / width) * 2 - 1, 1 - ((event.clientY - top) / height) * 2);
    ray.setFromCamera(spot, camera);
    const shown = item => { for (let next = item; next; next = next.parent) if (!next.visible) return false; return true; };
    const hit = ray.intersectObject(room.root, true).find(({ object }) => object.isMesh && shown(object));
    if (!hit) return null;
    return { station: hit.object.userData.station || placeAt(hit.point.x, hit.point.z), point: hit.point };
  }
  const pointers = new Map();
  let dragged = 0;
  let spread = 0;
  canvas.addEventListener('pointerdown', event => {
    if (view === 'screen') return;
    canvas.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, [event.clientX, event.clientY]);
    if (pointers.size === 1) dragged = 0;
    spread = 0;
  });
  canvas.addEventListener('pointermove', event => {
    const last = pointers.get(event.pointerId);
    if (!last) return;
    const [dx, dy] = [event.clientX - last[0], event.clientY - last[1]];
    pointers.set(event.pointerId, [event.clientX, event.clientY]);
    dragged += Math.abs(dx) + Math.abs(dy);
    if (pointers.size === 2) {
      const [a, b] = [...pointers.values()];
      const next = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (spread) zoom(spread / next);
      spread = next;
    } else if (dragged > 8) {
      if (view !== 'room') setView('room');
      orbit.yaw -= dx * 0.006;
      orbit.pitch = clamp(orbit.pitch + dy * 0.004, 0.22, 1.25);
    }
  });
  const zoom = amount => { orbit.distance = clamp(orbit.distance * amount, 2.6, 15); };
  const release = event => {
    if (!pointers.delete(event.pointerId) || dragged > 8 || pointers.size || event.type !== 'pointerup') return;
    const hit = pick(event);
    if (!hit) return;
    if (hit.station === 'computer' && posture === 'chair') act();
    else if (hit.station && !(hit.station === 'lights' && nearestStation([at.x, at.z]) === 'lights' && posture === 'up')) go(hit.station);
    else if (hit.station) room.toggleLights();
    else goTo(hit.point.x, hit.point.z);
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('wheel', event => { event.preventDefault(); if (view === 'room') zoom(1 + clamp(event.deltaY, -60, 60) * 0.0022); }, { passive: false });
  let hovering = 0;
  canvas.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || pointers.size || event.timeStamp - hovering < 90) return;
    hovering = event.timeStamp;
    const hit = pick(event);
    canvas.classList.toggle('is-place', Boolean(hit?.station));
  });
  window.addEventListener('keydown', event => {
    if (!running || event.ctrlKey || event.metaKey || event.altKey) return;
    if (MOVES[event.code]) { event.preventDefault(); held.add(event.code); }
    else if (event.code === 'KeyE' && !event.repeat) act();
  });
  window.addEventListener('keyup', event => held.delete(event.code));
  window.addEventListener('blur', () => held.clear());
  canvas.addEventListener('webglcontextlost', event => { event.preventDefault(); stop(); onLost(); });

  // ---- Drawing. Sharpness drops a level when the device cannot keep up. Browsers saving battery
  // draw 30 frames a second on purpose, so only slower than that counts.
  const sharpness = [2, 1.5, 1, 0.75].filter(ratio => ratio <= Math.max(1, devicePixelRatio));
  let level = 0;
  let slow = 0;
  let running = false;
  let last = 0;
  function resize() {
    const { clientWidth: width, clientHeight: height } = document.documentElement;
    renderer.setPixelRatio(Math.min(devicePixelRatio, sharpness[level]));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.fov = upright() ? 46 : 35;
    camera.updateProjectionMatrix();
  }
  function frame(now) {
    if (!running) return;
    requestAnimationFrame(frame);
    const passed = Math.min(0.3, Math.max(0, (now - last) / 1000));
    last = now;
    for (let left = passed; left > 0.0001 && running; left -= 0.04) tick(Math.min(0.04, left));
    if (!running) return;
    renderer.render(scene, camera);
    slow = passed > 0.042 ? slow + 1 : Math.max(0, slow - 2);
    if (slow > 30 && level < sharpness.length - 1) { level++; slow = 0; resize(); }
  }
  window.addEventListener('resize', () => { if (running) { resize(); refresh(); } });
  function refresh() {
    paint(room.main.canvas);
    room.main.texture.needsUpdate = true;
  }
  function start() {
    if (running) return;
    running = true;
    last = performance.now();
    held.clear();
    resize();
    requestAnimationFrame(frame);
  }
  function stop() { running = false; held.clear(); pointers.clear(); }

  resize();
  // A tall, narrow window needs a closer look at him; a wide one shows the whole room.
  orbit.distance = eased.distance = upright() ? 9.5 : 11;
  refresh();
  tick(0.001);
  await renderer.compileAsync(scene, camera);
  renderer.render(scene, camera);

  return {
    start, stop, go, act, refresh,
    rise: () => command(),
    // The first visit: he comes in through the door.
    enter() {
      if (calm()) [at.x, at.z] = ENTRY; else command(walk(ENTRY));
      start();
    },
    // Coming back from the desktop: he is at the desk, and the camera pulls away from the screen.
    leaveScreen() {
      queue = [];
      posture = 'chair';
      Object.assign(at, { x: AT_DESK[0], z: AT_DESK[1], heading: Math.PI, state: 'typing', feet: null });
      placeChair();
      arrow.visible = false;
      refresh();
      resize();
      view = 'screen';
      blend = null;
      for (let i = 0; i < 40; i++) figure.update(0.04, time, 'typing', 0);
      moveCamera(0.001);
      renderer.render(scene, camera);
      setView('desk', 1.5);
      start();
    },
  };
}
