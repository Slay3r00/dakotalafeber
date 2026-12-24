/* Restore desktop preferences before first paint; initialize controls when ready. */
(() => {
  const key = 'dakota-desktop-settings';
  const defaults = { theme: 'windows', wallpaper: 'theme', cursor: 'theme', reduceMotion: false, clock24: false, office: true };
  const choices = { theme: ['windows', 'linux'], wallpaper: ['theme', 'teal', 'dusk', 'midnight'], cursor: ['theme', 'system'] };
  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let saved = true;
  function normalize(value) {
    const result = { ...defaults };
    if (!value || typeof value !== 'object' || Array.isArray(value)) return result;
    for (const [name, options] of Object.entries(choices)) if (options.includes(value[name])) result[name] = value[name];
    for (const name of ['reduceMotion', 'clock24', 'office']) if (typeof value[name] === 'boolean') result[name] = value[name];
    return result;
  }
  let preferences = { ...defaults };
  try { preferences = normalize(JSON.parse(localStorage.getItem(key))); } catch { saved = false; }

  // Visits begin in the office. A link to a section, a refresh at the desk and data saving go straight to the desktop.
  let place = 'desktop';
  try {
    if (preferences.office && location.hash.length < 2 && !navigator.connection?.saveData && !sessionStorage.getItem('dakota-office-visited')) place = 'office';
  } catch {}
  document.documentElement.dataset.place = place;

  function apply() {
    const root = document.documentElement;
    root.dataset.desktopTheme = preferences.theme;
    root.dataset.desktopWallpaper = preferences.wallpaper;
    root.dataset.desktopCursor = preferences.cursor;
    root.dataset.desktopMotion = preferences.reduceMotion || motionQuery.matches ? 'reduced' : 'full';
    const linux = preferences.theme === 'linux';
    const startLabel = document.querySelector('#start-button strong');
    if (startLabel) startLabel.textContent = linux ? 'Applications' : 'start';
    const brand = document.querySelector('.desktop-brand small');
    if (brand) brand.textContent = linux ? 'Linux desktop · Personal edition' : 'Professional · Build 1999';
    const menu = document.getElementById('start-menu');
    if (menu) menu.setAttribute('aria-label', linux ? 'Applications menu' : 'Start menu');
    for (const input of document.querySelectorAll('[data-preference]')) {
      const value = preferences[input.dataset.preference];
      if (input.type === 'radio') input.checked = input.value === value;
      else if (input.type === 'checkbox') input.checked = value;
      else input.value = value;
    }
    const status = document.getElementById('settings-status');
    if (status) status.textContent = saved ? 'Changes apply instantly and are saved on this device.' : 'Changes apply for this visit. Browser storage is unavailable.';
    document.dispatchEvent(new CustomEvent('desktop:preferences', { detail: { ...preferences } }));
  }
  function update(values) {
    preferences = normalize({ ...preferences, ...values });
    try { localStorage.setItem(key, JSON.stringify(preferences)); saved = true; } catch { saved = false; }
    apply();
    return { ...preferences };
  }
  window.desktopPreferences = Object.freeze({
    get: () => ({ ...preferences }),
    update,
    reset: () => update(defaults),
  });
  apply();
  motionQuery.addEventListener('change', apply);
  window.addEventListener('storage', event => {
    if (event.key !== key) return;
    try { preferences = normalize(JSON.parse(event.newValue)); saved = true; apply(); } catch {}
  });
  document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('desktop-settings-form');
    form.addEventListener('submit', event => event.preventDefault());
    form.addEventListener('change', event => {
      const input = event.target.closest('[data-preference]');
      if (input) update({ [input.dataset.preference]: input.type === 'checkbox' ? input.checked : input.value });
    });
    document.getElementById('settings-reset').addEventListener('click', () => window.desktopPreferences.reset());
    document.getElementById('settings-arrange').addEventListener('click', () => {
      document.dispatchEvent(new CustomEvent('desktop:arrange-icons'));
      document.getElementById('settings-status').textContent = 'Desktop icons returned to their default positions.';
    });
    apply();
  });
})();
