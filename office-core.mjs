// The office's rules, with no drawing code: where things stand, how he moves, and how a leg bends.
// Distances are in meters. The middle of the floor is 0,0; x runs right and z runs toward the door.
export const ROOM = { x: 4, z: 3.25, height: 2.9 };
export const RADIUS = 0.25;

// Furniture outlines as [left, back, right, front].
export const OBSTACLES = {
  desk: [-1.2, -3.25, 1.2, -2.36],
  chair: [-0.3, -2.36, 0.3, -1.7],
  tower: [1.24, -3.2, 1.5, -2.7],
  rack: [-3.75, -3.2, -3.05, -2.4],
  safe: [-2.55, -3.2, -1.85, -2.6],
  lowShelf: [1.75, -3.2, 3.45, -2.8],
  bench: [3.25, -2.05, 4, 0.25],
  couch: [-3.95, -0.65, -3.0, 1.55],
  table: [-2.2, 0.05, -1.55, 0.9],
  lamp: [-3.8, 1.85, -3.4, 2.25],
  bookcase: [3.62, 0.9, 4, 2.7],
  dogBed: [2.35, 1.85, 3.05, 2.55],
  coffee: [-2.5, 2.8, -1.1, 3.25],
};

// `stand` is where he stops, `face` the way he turns, and `seat` where he ends up sitting.
export const STATIONS = {
  computer: { stand: [0.68, -1.74], face: Math.PI / 2, seat: [0, -2.02], seatFace: Math.PI },
  couch: { stand: [-2.62, 0.45], face: Math.PI / 2, seat: [-3.38, 0.45], seatFace: Math.PI / 2 },
  credentials: { stand: [-2.62, -1.15], face: -Math.PI / 2 },
  cases: { stand: [2.8, 0.1], face: Math.PI * 0.74 },
  lights: { stand: [-3.1, 2.4], face: -Math.PI * 0.62 },
};

export const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
export const mix = (from, to, amount) => from + (to - from) * amount;
export const smooth = amount => amount * amount * (3 - 2 * amount);
// Frame-rate independent easing toward a value.
export const damp = (from, to, rate, dt) => mix(from, to, 1 - Math.exp(-rate * dt));
// The short way around from one angle to another.
export const turnBetween = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

export function isFree(x, z, radius = RADIUS) {
  if (Math.abs(x) > ROOM.x - radius || Math.abs(z) > ROOM.z - radius) return false;
  return !Object.values(OBSTACLES).some(([left, back, right, front]) => {
    const dx = x - clamp(x, left, right);
    const dz = z - clamp(z, back, front);
    return dx * dx + dz * dz < radius * radius;
  });
}

// Moves one step, sliding along whatever is in the way.
export function step([x, z], dx, dz) {
  if (isFree(x + dx, z + dz)) return [x + dx, z + dz];
  if (dx && isFree(x + dx, z)) return [x + dx, z];
  if (dz && isFree(x, z + dz)) return [x, z + dz];
  return [x, z];
}

const CELL = 0.125;
const columns = Math.round((ROOM.x * 2) / CELL);
const rows = Math.round((ROOM.z * 2) / CELL);
const center = (column, row) => [(column + 0.5) * CELL - ROOM.x, (row + 0.5) * CELL - ROOM.z];
const cells = Array.from({ length: rows * columns }, (_, index) => isFree(...center(index % columns, Math.floor(index / columns))));

function nearestCell(x, z) {
  let best = -1;
  let distance = Infinity;
  cells.forEach((free, index) => {
    if (!free) return;
    const [cx, cz] = center(index % columns, Math.floor(index / columns));
    const next = (cx - x) ** 2 + (cz - z) ** 2;
    if (next < distance) [best, distance] = [index, next];
  });
  return best;
}

export function clearLine([ax, az], [bx, bz]) {
  const count = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.05);
  for (let i = 1; i < count; i++) if (!isFree(mix(ax, bx, i / count), mix(az, bz, i / count), RADIUS - 0.01)) return false;
  return true;
}

// Finds a walking route (A* on a grid, then straightened). A blocked goal becomes the closest open spot.
export function findPath(from, to) {
  const goalOpen = isFree(...to);
  if (goalOpen && clearLine(from, to)) return [to];
  const start = nearestCell(...from);
  const goal = nearestCell(...to);
  const [goalX, goalZ] = [goal % columns, Math.floor(goal / columns)];
  const guess = index => Math.hypot((index % columns) - goalX, Math.floor(index / columns) - goalZ);
  const cost = new Map([[start, 0]]);
  const previous = new Map();
  const open = new Map([[start, guess(start)]]);
  while (open.size) {
    let current = -1;
    let lowest = Infinity;
    for (const [index, value] of open) if (value < lowest) [current, lowest] = [index, value];
    if (current === goal) break;
    open.delete(current);
    const column = current % columns;
    const row = Math.floor(current / columns);
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
      const [c, r] = [column + dc, row + dr];
      if ((!dc && !dr) || c < 0 || r < 0 || c >= columns || r >= rows) continue;
      const next = r * columns + c;
      if (!cells[next] || !cells[row * columns + c] || !cells[r * columns + column]) continue;
      const total = cost.get(current) + Math.hypot(dc, dr);
      if (total < (cost.get(next) ?? Infinity)) {
        cost.set(next, total);
        previous.set(next, current);
        open.set(next, total + guess(next));
      }
    }
  }
  if (goal !== start && !previous.has(goal)) return [];
  const route = [];
  for (let index = goal; index !== undefined; index = previous.get(index)) route.unshift(center(index % columns, Math.floor(index / columns)));
  if (goalOpen) route.push(to);
  const path = [];
  let anchor = from;
  while (route.length) {
    let reach = 0;
    while (reach + 1 < route.length && clearLine(anchor, route[reach + 1])) reach++;
    anchor = route[reach];
    path.push(anchor);
    route.splice(0, reach + 1);
  }
  return path;
}

export function nearestStation([x, z], reach = 1.15) {
  let best = null;
  let distance = reach;
  for (const [name, { stand }] of Object.entries(STATIONS)) {
    const next = Math.hypot(stand[0] - x, stand[1] - z);
    if (next < distance) [best, distance] = [name, next];
  }
  return best;
}

// Bends a two-part leg so the ankle reaches a point relative to the hip (forward, up).
// Returns how far the thigh swings forward and how far the knee folds.
export function bendLeg(forward, up, thigh, shin) {
  const reach = clamp(Math.hypot(forward, up), Math.abs(thigh - shin) + 0.001, thigh + shin - 0.001);
  const aim = Math.atan2(forward, -up);
  const lift = Math.acos(clamp((thigh ** 2 + reach ** 2 - shin ** 2) / (2 * thigh * reach), -1, 1));
  const knee = Math.PI - Math.acos(clamp((thigh ** 2 + shin ** 2 - reach ** 2) / (2 * thigh * shin), -1, 1));
  return { thigh: aim + lift, knee };
}

// Furniture that means a place when it is clicked.
const PLACES = { desk: 'computer', chair: 'computer', tower: 'computer', couch: 'couch', lamp: 'lights', bench: 'cases' };
export function placeAt(x, z) {
  const hit = Object.entries(OBSTACLES).find(([name, [left, back, right, front]]) => PLACES[name] && x > left - 0.06 && x < right + 0.06 && z > back - 0.06 && z < front + 0.06);
  return hit ? PLACES[hit[0]] : null;
}

// What the main button offers, given where he is and what he is doing.
export function promptFor({ posture, near, view, busy, lights }) {
  if (busy) return null;
  if (posture === 'chair') return { action: 'use', label: 'Use the computer', extra: 'Stand up' };
  if (posture === 'couch') return { action: 'rise', label: 'Stand up' };
  if (near === 'computer') return { action: 'computer', label: 'Sit down at the computer' };
  if (near === 'couch') return { action: 'couch', label: 'Sit on the couch' };
  if (near === 'credentials') return view === near ? { action: 'open', label: 'Open all credentials' } : { action: 'look', label: 'Look at the credentials' };
  if (near === 'cases') return view === near ? { action: 'open', label: 'Open the projects' } : { action: 'look', label: 'Look at the case board' };
  if (near === 'lights') return { action: 'lights', label: lights ? 'Turn the lights down' : 'Turn the lights up' };
  return null;
}

// How far from a screen the camera must be for the screen to fill the whole view.
export function fillDistance(width, height, fieldOfView, aspect) {
  const half = Math.tan((fieldOfView * Math.PI) / 360);
  return Math.min(height / 2 / half, width / 2 / (half * aspect));
}
