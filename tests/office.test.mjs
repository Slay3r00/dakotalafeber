import test from 'node:test';
import assert from 'node:assert/strict';
import { OBSTACLES, ROOM, STATIONS, bendLeg, clearLine, fillDistance, findPath, isFree, nearestStation, placeAt, promptFor, step, turnBetween } from '../office-core.mjs';

const start = [1.2, 2.6];

test('every place in the office can be reached on foot without crossing furniture', () => {
  assert(isFree(...start));
  const points = [start, ...Object.values(STATIONS).map(station => station.stand)];
  for (const station of Object.values(STATIONS)) assert(isFree(...station.stand));
  for (const from of points) for (const to of points) {
    let at = from;
    for (const next of findPath(from, to)) { assert(clearLine(at, next), `${from} to ${to}`); at = next; }
    assert(Math.hypot(at[0] - to[0], at[1] - to[1]) < 0.01, `${from} to ${to} stops at ${at}`);
  }
});

test('choosing a spot inside furniture walks to the closest open floor', () => {
  const [left, back, right, front] = OBSTACLES.table;
  const end = findPath(start, [(left + right) / 2, (back + front) / 2]).at(-1);
  assert(isFree(...end));
  assert(Math.hypot(end[0] - (left + right) / 2, end[1] - (back + front) / 2) < 1);
});

test('walking never leaves the room or enters furniture, and slides along edges', () => {
  let at = start, seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5;
  let [dx, dz] = [0, 0];
  for (let i = 0; i < 20000; i++) {
    if (i % 40 === 0) [dx, dz] = [random() * 0.12, random() * 0.12];
    at = step(at, dx, dz);
    assert(isFree(...at), String(at));
  }
  const wall = step([0, ROOM.z - 0.26], 0.05, 0.05);
  assert.deepEqual(wall, [0.05, ROOM.z - 0.26]);
});

test('the nearest place is offered only when he is close to it', () => {
  assert.equal(nearestStation(STATIONS.couch.stand), 'couch');
  assert.equal(nearestStation([0.6, 1]), null);
});

test('a bent leg puts the ankle exactly where it was asked to be', () => {
  for (const [forward, up] of [[0, -0.8], [0.3, -0.75], [-0.25, -0.7], [0.42, -0.45]]) {
    const { thigh, knee } = bendLeg(forward, up, 0.42, 0.42);
    const shin = thigh - knee;
    assert(Math.abs(0.42 * Math.sin(thigh) + 0.42 * Math.sin(shin) - forward) < 1e-6);
    assert(Math.abs(0.42 * Math.cos(thigh) + 0.42 * Math.cos(shin) + up) < 1e-6);
    assert(knee >= 0);
  }
  assert(Math.abs(turnBetween(3, -3) - (2 * Math.PI - 6)) < 1e-9);
});

test('clicking furniture means the place it belongs to, and open floor means nothing', () => {
  const middle = ([left, back, right, front]) => [(left + right) / 2, (back + front) / 2];
  for (const [name, place] of [['desk', 'computer'], ['chair', 'computer'], ['couch', 'couch'], ['bench', 'cases'], ['lamp', 'lights'], ['table', null]]) assert.equal(placeAt(...middle(OBSTACLES[name])), place);
  assert.equal(placeAt(...start), null);
});

test('the computer is offered only once he is seated, and nothing is offered while he moves', () => {
  const standing = { posture: 'up', near: 'computer', view: 'room', busy: false, lights: true };
  assert.equal(promptFor(standing).action, 'computer');
  assert.equal(promptFor({ ...standing, posture: 'chair', near: null }).action, 'use');
  assert.equal(promptFor({ ...standing, busy: true }), null);
  assert.equal(promptFor({ ...standing, near: null }), null);
  assert.equal(promptFor({ ...standing, near: 'cases' }).action, 'look');
  assert.equal(promptFor({ ...standing, near: 'cases', view: 'cases' }).action, 'open');
});

test('the monitor covers the whole window at the end of the camera move, whatever its shape', () => {
  const [width, height] = [0.86, 0.48375];
  for (const [field, aspect] of [[35, 1.6], [35, 2.4], [46, 0.46]]) {
    const seen = 2 * fillDistance(width, height, field, aspect) * Math.tan((field * Math.PI) / 360);
    assert(seen <= height + 1e-9 && seen * aspect <= width + 1e-9);
    assert(Math.abs(seen - height) < 1e-9 || Math.abs(seen * aspect - width) < 1e-9);
  }
});
