// Moves the visitor between the 3D office and the desktop. The office itself is only downloaded
// when it is about to be shown, and the desktop takes over whenever 3D graphics are unavailable.
const root = document.documentElement;
const office = document.getElementById('office');
const find = selector => office.querySelector(selector);
const canvas = find('canvas');
const prompt = find('.office-prompt');
const [mainButton, secondButton] = prompt.querySelectorAll('button');
const status = find('[role="status"]');
const visited = 'dakota-office-visited';
const calm = () => root.dataset.desktopMotion === 'reduced';
const text = (element, selector) => element.querySelector(selector)?.textContent.replace(/\s+/g, ' ').trim() || '';
let scene = null;
let loading = null;
let focusPrompt = false;

const remember = value => { try { if (value) sessionStorage.setItem(visited, 'yes'); else sessionStorage.removeItem(visited); } catch {} };

// The certificates and the case board show what the page itself says.
const content = () => ({
  credentials: [...document.querySelectorAll('.credential-card')].map(card => ({ title: text(card, 'strong'), issuer: text(card, 'em'), seal: text(card, '.credential-seal'), date: text(card, '.credential-year') })),
  projects: [
    ...[...document.querySelectorAll('.feature-project')].map(card => ({ name: text(card, '.feature-copy h3'), detail: text(card, '.feature-lede') })),
    ...[...document.querySelectorAll('.story-card')].map(card => ({ name: text(card, 'h3'), detail: text(card, 'dl div:nth-child(2) dd') })),
  ],
});

const spoken = { chair: 'Seated at the computer.', couch: 'Sitting on the couch.', credentials: 'At the credentials wall.', cases: 'At the case board.', computer: 'Next to the desk.', lights: 'Next to the lamp.' };
function show(state, offer) {
  office.dataset.posture = state.posture;
  office.dataset.near = state.near || '';
  office.dataset.view = state.view;
  office.dataset.busy = String(state.busy);
  const hadFocus = prompt.contains(document.activeElement);
  prompt.hidden = !offer;
  if (offer) {
    mainButton.querySelector('span').textContent = offer.label;
    secondButton.hidden = !offer.extra;
    secondButton.textContent = offer.extra || '';
    if (focusPrompt || (hadFocus && document.activeElement !== mainButton && secondButton.hidden)) mainButton.focus({ preventScroll: true });
    focusPrompt = false;
  } else if (hadFocus) {
    // The button goes away while he moves. Keyboard focus waits nearby and returns with the next offer.
    focusPrompt = true;
    find('.office-places button').focus({ preventScroll: true });
  }
  const now = state.busy ? '' : spoken[state.posture === 'up' ? state.near : state.posture] || '';
  if (now && status.textContent !== now) status.textContent = now;
}

function showDesktop({ launch, fade = true } = {}) {
  remember(true);
  if (root.dataset.place === 'desktop') return;
  if (fade && !calm()) {
    office.classList.add('is-leaving');
    office.addEventListener('transitionend', finish, { once: true });
    setTimeout(finish, 600);
  } else finish();
  root.dataset.place = 'desktop';
  if (launch) document.dispatchEvent(new CustomEvent('desktop:launch', { detail: { target: launch } }));
  else if (!document.querySelector('.portfolio-app:not(.is-closed):not(.is-minimized)')) document.querySelector('.intro-primary').focus({ preventScroll: true });
  function finish() {
    if (root.dataset.place !== 'desktop') return;
    office.classList.remove('is-leaving');
    scene?.stop();
  }
}

function unavailable() {
  root.dataset.office = 'off';
  showDesktop({ fade: false });
}

function load() {
  loading ||= (async () => {
    const [{ createOffice }, { paintDesktop }] = await Promise.all([import('./office-scene.mjs?v=a800e73f'), import('./office-screen.mjs?v=1a715ef9'), document.fonts.ready]);
    scene = await createOffice({ canvas, content: content(), calm, paint: paintDesktop, onChange: show, onUse: () => showDesktop(), onOpen: target => showDesktop({ launch: target }), onLost: unavailable });
    office.classList.add('is-ready');
    // Pictures that arrive late still have to appear on the monitor.
    for (const image of document.querySelectorAll('.desktop-environment img')) if (!image.complete) image.addEventListener('load', () => scene.refresh(), { once: true });
  })();
  return loading;
}

async function arrive() {
  try {
    await load();
    if (root.dataset.place === 'office') scene.enter();
  } catch (error) {
    console.info('The 3D office is not available here, so the desktop opened instead.', error);
    unavailable();
  }
}

async function returnToOffice() {
  if (root.dataset.place === 'office') return;
  remember(false);
  if (location.hash) history.replaceState(null, '', location.pathname + location.search);
  office.classList.remove('is-leaving');
  office.dataset.view = 'screen';
  focusPrompt = true;
  if (!scene) root.dataset.place = 'office';
  try {
    await load();
    scene.leaveScreen();
    root.dataset.place = 'office';
  } catch { unavailable(); }
}

find('.office-skip').addEventListener('click', () => showDesktop());
mainButton.addEventListener('click', () => scene?.act());
secondButton.addEventListener('click', () => scene?.rise());
find('.office-places').addEventListener('click', event => {
  const place = event.target.closest('[data-place-name]')?.dataset.placeName;
  if (place) scene?.go(place);
});
for (const type of ['pointerdown', 'keydown']) document.addEventListener(type, () => {
  if (document.activeElement !== find('.office-places button')) focusPrompt = false;
  if (root.dataset.place === 'office' && scene) office.classList.add('is-used');
});
document.querySelectorAll('[data-office-open]').forEach(button => button.addEventListener('click', returnToOffice));
// Opening any app brings the desktop forward.
document.addEventListener('desktop:launch', event => { if (event.detail?.target === 'office') returnToOffice(); else showDesktop({ fade: false }); });
document.addEventListener('desktop:preferences', () => { if (root.dataset.place === 'office') scene?.refresh(); });
window.addEventListener('hashchange', () => { if (location.hash.length > 1) showDesktop({ fade: false }); });
if (root.dataset.place === 'office') arrive();
