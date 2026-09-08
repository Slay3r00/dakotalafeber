import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { createTerminal } from '../terminal-core.mjs';

const source = readFileSync(new URL('../settings.js', import.meta.url), 'utf8');
const key = 'dakota-desktop-settings';
function setup({ initial = null, blocked = false, reduced = false } = {}) {
  const storage = new Map([[key, initial], ['unrelated', 'keep me']]);
  const documentEvents = {}, windowEvents = {}, dispatched = [];
  const element = (fields = {}) => ({ listeners: {}, textContent: '', setAttribute(name, value) { this[name] = value; }, addEventListener(name, callback) { this.listeners[name] = callback; }, ...fields });
  const controls = [element({ type: 'radio', value: 'windows', dataset: { preference: 'theme' } }), element({ type: 'radio', value: 'linux', dataset: { preference: 'theme' } }), element({ type: 'select', dataset: { preference: 'wallpaper' } }), element({ type: 'select', dataset: { preference: 'cursor' } }), element({ type: 'checkbox', dataset: { preference: 'reduceMotion' } }), element({ type: 'checkbox', dataset: { preference: 'clock24' } })];
  controls.forEach(control => { control.closest = () => control; });
  const ids = Object.fromEntries(['start-button', 'settings-status', 'desktop-settings-form', 'settings-reset', 'settings-arrange'].map(id => [id, element()]));
  const label = element(), brand = element();
  const document = {
    documentElement: { dataset: {} },
    getElementById: id => ids[id] || null,
    querySelector: selector => selector === '#start-button strong' ? label : selector === '.desktop-brand small' ? brand : null,
    querySelectorAll: () => controls,
    addEventListener: (name, callback) => { (documentEvents[name] ||= []).push(callback); },
    dispatchEvent: event => { dispatched.push(event); for (const callback of documentEvents[event.type] || []) callback(event); },
  };
  const motion = { matches: reduced, addEventListener: (name, callback) => { motion.changed = callback; } };
  const window = { matchMedia: () => motion, addEventListener: (name, callback) => { windowEvents[name] = callback; } };
  runInNewContext(source, {
    document, window,
    localStorage: { getItem(name) { if (blocked) throw Error('blocked'); return storage.get(name) || null; }, setItem(name, value) { if (blocked) throw Error('blocked'); storage.set(name, value); } },
    CustomEvent: class { constructor(type, options = {}) { this.type = type; this.detail = options.detail; } },
  });
  document.dispatchEvent({ type: 'DOMContentLoaded' });
  return { preferences: window.desktopPreferences, document, storage, controls, ids, label, brand, motion, windowEvents, dispatched };
}

test('settings restore before use and update the visible theme, controls, and saved preferences', () => {
  const app = setup();
  assert.equal(app.document.documentElement.dataset.desktopTheme, 'windows');
  const linux = app.controls[1];
  app.ids['desktop-settings-form'].listeners.change({ target: linux });
  assert.equal(app.preferences.get().theme, 'linux');
  assert.equal(app.label.textContent, 'Applications');
  assert.equal(linux.checked, true);
  assert.equal(app.controls[0].checked, false);
  app.preferences.update({ wallpaper: 'dusk', cursor: 'system', reduceMotion: true, clock24: true });
  const saved = app.storage.get(key);
  const reload = setup({ initial: saved });
  assert.equal(reload.document.documentElement.dataset.desktopTheme, 'linux');
  assert.equal(reload.document.documentElement.dataset.desktopWallpaper, 'dusk');
  assert.equal(reload.document.documentElement.dataset.desktopMotion, 'reduced');
  assert.equal(reload.preferences.get().clock24, true);
  assert.equal(reload.controls[5].checked, true);
  assert.equal(app.dispatched.at(-1).detail.cursor, 'system');
});

test('invalid saved settings are normalized and unavailable storage does not prevent theme switching', () => {
  for (const initial of ['null', '[]', 'broken JSON', '{"theme":"unknown","wallpaper":"url(bad)","clock24":"true"}']) {
    const app = setup({ initial });
    assert.equal(app.preferences.get().theme, 'windows');
    assert.equal(app.preferences.get().wallpaper, 'theme');
    assert.equal(app.preferences.get().clock24, false);
  }
  const app = setup({ blocked: true });
  app.preferences.update({ theme: 'linux' });
  assert.equal(app.document.documentElement.dataset.desktopTheme, 'linux');
  assert.match(app.ids['settings-status'].textContent, /unavailable/);
});

test('reset only resets desktop settings and icon arrangement is an explicit separate action', () => {
  const app = setup();
  app.preferences.update({ theme: 'linux', wallpaper: 'midnight', clock24: true });
  app.ids['settings-reset'].listeners.click();
  assert.equal(app.label.textContent, 'start');
  assert.equal(app.brand.textContent, 'Professional · Build 1999');
  assert.equal(app.storage.get('unrelated'), 'keep me');
  assert.equal(app.dispatched.some(event => event.type === 'desktop:arrange-icons'), false);
  app.ids['settings-arrange'].listeners.click();
  assert.equal(app.dispatched.at(-1).type, 'desktop:arrange-icons');
});

test('device reduced motion stays respected and changes in another tab update the same UI', () => {
  const app = setup({ reduced: true });
  app.preferences.update({ reduceMotion: false });
  assert.equal(app.document.documentElement.dataset.desktopMotion, 'reduced');
  app.motion.matches = false; app.motion.changed();
  assert.equal(app.document.documentElement.dataset.desktopMotion, 'full');
  app.windowEvents.storage({ key, newValue: '{"theme":"linux","wallpaper":"teal"}' });
  assert.equal(app.label.textContent, 'Applications');
  assert.equal(app.document.documentElement.dataset.desktopWallpaper, 'teal');
  app.windowEvents.storage({ key, newValue: null });
  assert.equal(app.label.textContent, 'start');
});

test('Linux terminal paths and prompts switch without losing the folder or command history', () => {
  let theme = 'windows';
  const terminal = createTerminal(() => ({ repos: [] }), undefined, () => theme);
  terminal.run('cd projects');
  assert.equal(terminal.prompt, 'C:\\Users\\Guest\\projects>');
  theme = 'linux';
  assert.equal(terminal.prompt, 'guest@dakota:~/projects$');
  assert.equal(terminal.run('pwd').text, '/home/guest/projects');
  assert.equal(terminal.run('cd /home/guest').error, undefined);
  assert.equal(terminal.prompt, 'guest@dakota:~$');
  assert.equal(terminal.run('cd ~/projects').error, undefined);
  assert.equal(terminal.run('open settings').target, 'settings');
  theme = 'windows';
  assert.equal(terminal.prompt, 'C:\\Users\\Guest\\projects>');
  assert.ok(terminal.history.includes('cd projects'));
});
