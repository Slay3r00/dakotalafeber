/* Desktop controls are isolated from the portfolio and its GitHub feed. */
(() => {
  const $ = (selector, root = document) => root.querySelector(selector);
  const all = (selector, root = document) => [...root.querySelectorAll(selector)];
  const start = $('#start-menu');
  const startButton = $('#start-button');
  const apps = [];
  let activeApp = null;
  let focusSequence = 0;
  // Small screens show every window full size; the stylesheet positions them.
  const compact = window.matchMedia('(max-width: 650px)');
  const minimum = { width: 340, height: 240 };
  const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
  // Where layout puts an element, whatever animation is running on it.
  const geometry = ({ offsetLeft: left, offsetTop: top, offsetWidth: width, offsetHeight: height }) => ({ left, top, width, height });

  function desktopSize() {
    return { width: document.documentElement.clientWidth, height: Math.max(0, window.innerHeight - $('.desktop-taskbar').offsetHeight) };
  }

  function boundedRect(rect) {
    const desktop = desktopSize();
    const width = Math.min(rect.width, desktop.width);
    const height = Math.min(rect.height, desktop.height);
    return { width, height, left: Math.max(0, Math.min(desktop.width - width, rect.left)), top: Math.max(0, Math.min(desktop.height - height, rect.top)) };
  }

  function writeRect(element, rect) {
    Object.assign(element.style, { left: `${rect.left}px`, top: `${rect.top}px`, width: `${rect.width}px`, height: `${rect.height}px`, right: 'auto', bottom: 'auto' });
  }

  // The part of the desktop a window fills when it is maximized or snapped to a side.
  function zoneRect(zone) {
    const { width, height } = desktopSize();
    const half = Math.round(width / 2);
    if (zone === 'left') return { left: 0, top: 0, width: half, height };
    if (zone === 'right') return { left: half, top: 0, width: width - half, height };
    return { left: 0, top: 0, width, height };
  }

  const snapPreview = document.createElement('div');
  snapPreview.className = 'snap-preview';
  snapPreview.setAttribute('aria-hidden', 'true');
  document.body.append(snapPreview);
  function previewZone(zone) {
    snapPreview.classList.toggle('visible', Boolean(zone));
    if (zone) writeRect(snapPreview, zoneRect(zone));
  }

  // Runs after the current handler, so scrolling to a section never measures a half-open window.
  function animate(element, duration, frames) {
    if (document.documentElement.dataset.desktopMotion === 'reduced') return;
    queueMicrotask(() => {
      element.getAnimations().forEach(animation => animation.cancel());
      element.animate(frames, { duration, easing: 'cubic-bezier(.2,.8,.2,1)' });
    });
  }

  function setStart(open) {
    start.classList.toggle('open', open);
    start.inert = !open;
    start.setAttribute('aria-hidden', String(!open));
    startButton.setAttribute('aria-expanded', String(open));
  }

  // Pointer capture keeps a drag continuous, including when crossing window content.
  // Cancel and lost-capture share cleanup so an interrupted gesture never stays active.
  function makeDraggable(handle, begin, move, finish) {
    let gesture = null;
    let suppressUntil = 0;
    function end(event) {
      if (!gesture || (event.pointerId != null && event.pointerId !== gesture.id)) return;
      const completed = gesture;
      gesture = null;
      handle.classList.remove('is-dragging');
      document.body.classList.remove('desktop-dragging');
      if (handle.hasPointerCapture(completed.id)) handle.releasePointerCapture(completed.id);
      if (completed.moved) {
        suppressUntil = performance.now() + 450;
        finish?.(completed.data, event);
      }
    }
    handle.addEventListener('pointerdown', event => {
      if (event.button !== 0 || event.isPrimary === false || gesture || event.target.closest('.window-actions')) return;
      const data = begin(event);
      if (!data) return;
      gesture = { id: event.pointerId, x: event.clientX, y: event.clientY, data, moved: false };
      handle.setPointerCapture(event.pointerId);
    });
    handle.addEventListener('pointermove', event => {
      if (!gesture || event.pointerId !== gesture.id) return;
      const dx = event.clientX - gesture.x;
      const dy = event.clientY - gesture.y;
      if (!gesture.moved && Math.hypot(dx, dy) < 6) return;
      event.preventDefault();
      gesture.moved = true;
      handle.classList.add('is-dragging');
      document.body.classList.add('desktop-dragging');
      move(gesture.data, dx, dy, event);
    });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(type => handle.addEventListener(type, end));
    window.addEventListener('blur', end);
    window.addEventListener('resize', end);
    handle.addEventListener('dragstart', event => event.preventDefault());
    handle.addEventListener('click', event => {
      if (event.detail !== 0 && performance.now() < suppressUntil) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    }, true);
    handle.addEventListener('dblclick', event => {
      if (performance.now() < suppressUntil) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    }, true);
    return () => performance.now() < suppressUntil;
  }

  // Arrow keys move or resize by 10 pixels, or by 1 with Shift.
  function arrowStep(event) {
    const size = event.shiftKey ? 1 : 10;
    return { ArrowLeft: [-size, 0], ArrowRight: [size, 0], ArrowUp: [0, -size], ArrowDown: [0, size] }[event.key];
  }

  function focusApp(app) {
    activeApp = app;
    if (app) app.lastFocused = ++focusSequence;
    [...apps].sort((a, b) => a.lastFocused - b.lastFocused).forEach((item, index) => {
      const active = item === app;
      item.element.style.zIndex = String(20 + index);
      item.element.classList.toggle('active-window', active);
      item.task.classList.toggle('active', active);
      item.task.setAttribute('aria-pressed', String(active));
    });
  }

  function registerApp(id, taskId, launcherId) {
    const element = document.getElementById(id);
    const titlebar = $('.portfolio-titlebar', element);
    const name = id.replace('-app', '');
    const app = { element, titlebar, task: document.getElementById(taskId), launcher: document.getElementById(launcherId), rect: null, zone: null, open: false, minimized: false, lastFocused: 0 };
    apps.push(app);
    // Closed windows leave the page's reading order. Set here so the portfolio stays readable without JavaScript.
    element.inert = true;
    element.setAttribute('aria-hidden', 'true');

    // app.rect holds only what the visitor chose by moving or resizing the window. Fitting to a
    // smaller browser never changes it, so the window returns to its place when there is room again.
    // app.zone is 'full' (maximized), 'left' or 'right' (snapped), or null.
    app.fit = () => {
      if (app.zone === 'full' || (app.zone && !compact.matches)) writeRect(element, zoneRect(app.zone));
      else if (app.rect && !compact.matches) writeRect(element, boundedRect(app.rect));
      else ['left', 'top', 'width', 'height', 'right', 'bottom'].forEach(name => element.style.removeProperty(name));
    };
    app.moveTo = (start, dx, dy) => {
      const { left, top } = boundedRect({ ...start, left: start.left + dx, top: start.top + dy });
      app.rect = { ...(app.rect || start), left, top };
      app.fit();
    };
    app.resize = (start, edge, dx, dy) => {
      const desktop = desktopSize();
      const right = start.left + start.width;
      const bottom = start.top + start.height;
      const rect = { ...start };
      if (edge.includes('w')) rect.left = clamp(start.left + dx, 0, right - minimum.width);
      if (edge.includes('n')) rect.top = clamp(start.top + dy, 0, bottom - minimum.height);
      rect.width = edge.includes('e') ? clamp(start.width + dx, minimum.width, desktop.width - start.left) : right - rect.left;
      rect.height = edge.includes('s') ? clamp(start.height + dy, minimum.height, desktop.height - start.top) : bottom - rect.top;
      app.rect = rect;
      app.setZone(null);
    };
    app.setZone = zone => {
      app.zone = zone;
      element.classList.toggle('maximized', zone === 'full');
      element.classList.toggle('snapped', zone === 'left' || zone === 'right');
      const button = $('[data-window-action="maximize"]', element);
      button.setAttribute('aria-label', `${zone === 'full' ? 'Restore' : 'Maximize'} ${name}`);
      button.textContent = zone === 'full' ? '❐' : '□';
      app.fit();
    };
    // Choosing the zone a window already fills returns it to its own size.
    app.toggleZone = zone => {
      const from = geometry(element);
      app.setZone(app.zone === zone ? null : zone);
      const to = geometry(element);
      animate(element, 180, [
        { transformOrigin: '0 0', transform: `translate(${from.left - to.left}px,${from.top - to.top}px) scale(${from.width / to.width},${from.height / to.height})` },
        { transformOrigin: '0 0', transform: 'none' },
      ]);
    };
    const towardTask = () => {
      const from = geometry(element);
      const task = app.task.getBoundingClientRect();
      return `translate(${task.left + task.width / 2 - from.left - from.width / 2}px,${task.top - from.top - from.height / 2}px) scale(.08)`;
    };
    app.show = () => {
      const { open, minimized } = app;
      app.open = true;
      app.minimized = false;
      element.classList.remove('is-closed', 'is-minimized');
      element.inert = false;
      element.setAttribute('aria-hidden', 'false');
      app.task.hidden = false;
      app.fit();
      if (minimized) animate(element, 200, [{ opacity: .2, transform: towardTask() }, { opacity: 1, transform: 'none' }]);
      else if (!open) animate(element, 170, [{ opacity: 0, transform: 'translateY(8px) scale(.97)' }, { opacity: 1, transform: 'none' }]);
      focusApp(app);
      setStart(false);
      titlebar.focus({ preventScroll: true });
      document.dispatchEvent(new CustomEvent('desktop:opened', { detail: { app: id } }));
    };
    app.hide = (close = false) => {
      animate(element, close ? 130 : 190, [{ visibility: 'visible', opacity: 1, transform: 'none' }, { visibility: 'visible', opacity: 0, transform: close ? 'scale(.97)' : towardTask() }]);
      app.open = !close;
      app.minimized = !close;
      element.classList.toggle('is-closed', close);
      element.classList.toggle('is-minimized', !close);
      element.inert = true;
      element.setAttribute('aria-hidden', 'true');
      app.task.hidden = close;
      if (activeApp === app) focusApp(apps.filter(item => item !== app && item.open && !item.minimized).sort((a, b) => b.lastFocused - a.lastFocused)[0] || null);
      (close ? app.launcher : app.task).focus({ preventScroll: true });
    };
    element.addEventListener('pointerdown', () => { focusApp(app); setStart(false); });
    element.addEventListener('focusin', () => focusApp(app));
    app.task.addEventListener('click', () => app === activeApp && !app.minimized ? app.hide() : app.show());
    all('[data-window-action]', element).forEach(button => button.addEventListener('click', () => {
      const action = button.dataset.windowAction;
      if (action === 'minimize') app.hide();
      if (action === 'close') app.hide(true);
      if (action === 'maximize') app.toggleZone('full');
    }));
    makeDraggable(titlebar, () => compact.matches ? null : geometry(element), (start, dx, dy, event) => {
      if (app.zone) {
        // Pulling a window off its edge returns it to its own size, still under the pointer.
        const grabbed = (event.clientX - dx - start.left) / start.width;
        app.setZone(null);
        const { width, height } = geometry(element);
        Object.assign(start, { left: event.clientX - dx - width * grabbed, width, height });
      }
      app.moveTo(start, dx, dy);
      start.zone = event.clientY <= 4 ? 'full' : event.clientX <= 10 ? 'left' : event.clientX >= desktopSize().width - 10 ? 'right' : null;
      previewZone(start.zone);
    }, ({ zone }, event) => {
      previewZone(null);
      if (zone && event.type === 'pointerup') app.toggleZone(zone);
    });
    titlebar.addEventListener('dblclick', event => { if (!event.target.closest('button')) app.toggleZone('full'); });
    titlebar.addEventListener('keydown', event => {
      if (event.target !== titlebar) return;
      const zone = { Enter: 'full', Home: 'left', End: 'right' }[event.key];
      const step = arrowStep(event);
      if (!zone && !step) return;
      event.preventDefault();
      if (zone === 'full' || (zone && !compact.matches)) app.toggleZone(zone);
      else if (step && !app.zone && !compact.matches) app.moveTo(geometry(element), ...step);
    });
    for (const edge of ['n', 'e', 's', 'w', 'ne', 'nw', 'sw', 'se']) {
      // The lower right corner is also a button, so the arrow keys can resize the window.
      const handle = document.createElement(edge === 'se' ? 'button' : 'div');
      handle.className = `resize-edge resize-${edge}`;
      if (edge === 'se') {
        handle.type = 'button';
        handle.setAttribute('aria-label', `Resize ${name}. Drag or use arrow keys.`);
        handle.addEventListener('keydown', event => {
          const step = arrowStep(event);
          if (!step) return;
          event.preventDefault();
          app.resize(geometry(element), edge, ...step);
        });
      }
      element.append(handle);
      makeDraggable(handle, () => geometry(element), (start, dx, dy) => app.resize(start, edge, dx, dy));
    }
    return app;
  }

  const portfolio = registerApp('portfolio-app', 'taskbar-app', 'desktop-portfolio-icon');
  const browser = registerApp('browser-app', 'taskbar-browser', 'desktop-browser-icon');
  const terminal = registerApp('terminal-app', 'taskbar-terminal', 'desktop-terminal-icon');
  const games = Object.fromEntries(['mahjongg', 'solitaire', 'mines'].map(name => [name, registerApp(`${name}-app`, `taskbar-${name}`, `desktop-${name}-icon`)]));
  const settings = registerApp('settings-app', 'taskbar-settings', 'start-button');
  let firstPortfolioOpen = true;
  function openPortfolio() {
    portfolio.show();
    if (firstPortfolioOpen) {
      firstPortfolioOpen = false;
      // A bookmarked section is honored only after the visitor opens the app.
      const target = document.getElementById(location.hash.slice(1));
      if (target && portfolio.element.contains(target)) target.scrollIntoView({ block: 'start', behavior: 'instant' });
    }
  }

  all('[data-shortcut]').forEach((container, shortcutIndex) => {
    const icon = $('.desktop-icon', container);
    const key = container.dataset.shortcut === 'portfolio' ? 'dakota-desktop-icon-position' : `dakota-${container.dataset.shortcut}-icon-position`;
    let placedByVisitor = false;
    function defaultPosition() {
      const { width, height } = desktopSize();
      // Phones fill rows across the top, leaving the space below for the introduction.
      if (compact.matches) {
        const cell = (width - 16) / 3;
        place(8 + (shortcutIndex % 3) * cell + (cell - container.offsetWidth) / 2, 14 + Math.floor(shortcutIndex / 3) * 108);
      } else {
        const rows = Math.max(1, Math.min(3, Math.floor((height - 26) / 156)));
        place(18 + Math.floor(shortcutIndex / rows) * 132, 26 + (shortcutIndex % rows) * 156);
      }
    }
    function place(left, top) {
      const rect = boundedRect({ left, top, width: container.offsetWidth, height: container.offsetHeight });
      container.style.left = `${rect.left}px`;
      container.style.top = `${rect.top}px`;
    }
    function save() {
      placedByVisitor = true;
      try { localStorage.setItem(key, JSON.stringify({ x: container.offsetLeft, y: container.offsetTop })); } catch {}
    }
    try {
      const position = JSON.parse(localStorage.getItem(key));
      if (Number.isFinite(position?.x) && Number.isFinite(position?.y)) { place(position.x, position.y); placedByVisitor = true; }
    } catch {}
    if (!placedByVisitor) defaultPosition();
    const launchers = { portfolio: openPortfolio, browser: () => openBrowser(), terminal: () => terminal.show(), ...Object.fromEntries(Object.entries(games).map(([name, app]) => [name, () => app.show()])) };
    const launch = () => launchers[container.dataset.shortcut]?.();
    makeDraggable(icon, () => {
      all('.desktop-icon').forEach(item => item.classList.toggle('selected', item === icon));
      return { left: container.offsetLeft, top: container.offsetTop };
    }, (origin, dx, dy) => place(origin.left + dx, origin.top + dy), save);
    icon.addEventListener('click', event => {
      icon.classList.add('selected');
      // Native keyboard activation has detail 0; touch/pen use one tap.
      if (event.detail === 0 || event.pointerType === 'touch' || event.pointerType === 'pen' || matchMedia('(pointer: coarse)').matches) launch();
    });
    icon.addEventListener('dblclick', launch);
    icon.addEventListener('keydown', event => {
      const step = arrowStep(event);
      if (!step) return;
      event.preventDefault();
      place(container.offsetLeft + step[0], container.offsetTop + step[1]);
      save();
    });
    window.addEventListener('resize', () => placedByVisitor ? place(container.offsetLeft, container.offsetTop) : defaultPosition());
    document.addEventListener('desktop:arrange-icons', () => {
      placedByVisitor = false;
      try { localStorage.removeItem(key); } catch {}
      defaultPosition();
    });
  });
  window.addEventListener('resize', () => apps.forEach(app => app.fit()));

  startButton.addEventListener('click', () => setStart(start.inert));
  document.addEventListener('pointerdown', event => {
    if (!event.target.closest('.start-menu, .start-button')) setStart(false);
    if (!event.target.closest('.desktop-icon, .portfolio-app, .desktop-taskbar, .start-menu')) all('.desktop-icon').forEach(icon => icon.classList.remove('selected'));
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !start.inert) { setStart(false); startButton.focus(); }
  });
  all('[data-desktop-open]').forEach(button => button.addEventListener('click', openPortfolio));
  all('[data-terminal-open]').forEach(button => button.addEventListener('click', () => terminal.show()));
  all('[data-settings-open]').forEach(button => button.addEventListener('click', () => settings.show()));
  all('[data-game-open]').forEach(button => button.addEventListener('click', () => games[button.dataset.gameOpen]?.show()));
  document.addEventListener('desktop:terminal-exit', () => terminal.hide(true));
  document.addEventListener('desktop:launch', event => {
    const target = event.detail?.target;
    if (['github', 'linkedin'].includes(target)) openBrowser(target);
    else if (target === 'browser') openBrowser();
    else if (target === 'portfolio') openPortfolio();
    else if (target === 'settings') settings.show();
    else if (games[target]) games[target].show();
    else if (['work', 'expertise', 'experience', 'credentials', 'activity', 'contact'].includes(target)) {
      openPortfolio();
      history.replaceState(null, '', `#${target}`);
      document.getElementById(target)?.scrollIntoView({ block: 'start', behavior: 'instant' });
    }
  });
  $('.skip-link').addEventListener('click', openPortfolio);
  // A direct link to a section, such as one from a resume, opens the portfolio right away.
  // While the window is already open, in-page navigation keeps its normal smooth scrolling.
  function openHashTarget() {
    const target = location.hash.length > 1 && document.getElementById(location.hash.slice(1));
    if (!target || !portfolio.element.contains(target) || (portfolio.open && !portfolio.minimized)) return;
    openPortfolio();
    target.scrollIntoView({ block: 'start', behavior: 'instant' });
  }
  openHashTarget();
  window.addEventListener('hashchange', openHashTarget);
  function updateClock() {
    const clock24 = window.desktopPreferences?.get().clock24;
    $('#desktop-clock').textContent = new Intl.DateTimeFormat('en-US', { hour: '2-digit', minute: '2-digit', hourCycle: clock24 ? 'h23' : 'h12' }).format(new Date());
  }
  document.addEventListener('desktop:preferences', () => {
    updateClock();
    apps.forEach(app => app.fit());
  });
  updateClock();
  setInterval(updateClock, 30000);

  const destinations = { github: 'https://github.com/Slay3r00', linkedin: 'https://www.linkedin.com/in/dakota-lafeber2' };
  let selectedProfile = 'github';
  let githubLive = false;
  function selectProfile(profile) {
    selectedProfile = destinations[profile] ? profile : 'github';
    const name = selectedProfile === 'github' ? 'GitHub' : 'LinkedIn';
    $('#browser-address').value = destinations[selectedProfile];
    $('#browser-external').href = destinations[selectedProfile];
    $('#browser-window-title').textContent = `${name} — Web Browser`;
    $('#browser-source-label').textContent = selectedProfile === 'github' ? (githubLive ? 'GitHub API · Live profile preview' : 'GitHub · Saved profile preview') : 'LinkedIn · Profile details provided by DaKota';
    all('[data-browser-tab]').forEach(tab => {
      const selected = tab.dataset.browserTab === selectedProfile;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      document.getElementById(tab.getAttribute('aria-controls')).hidden = !selected;
    });
  }
  function openBrowser(profile = selectedProfile) { selectProfile(profile); browser.show(); }
  all('[data-browser-open]').forEach(button => button.addEventListener('click', () => openBrowser(button.dataset.browserOpen)));
  all('[data-browser-tab]').forEach(tab => {
    tab.addEventListener('click', () => selectProfile(tab.dataset.browserTab));
    tab.addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      const next = event.key === 'Home' ? 'github' : event.key === 'End' ? 'linkedin' : selectedProfile === 'github' ? 'linkedin' : 'github';
      selectProfile(next);
      $(`#browser-tab-${next}`).focus();
    });
  });
  // Profile links open inside the desktop; modified clicks retain normal link behavior.
  portfolio.element.addEventListener('click', event => {
    const link = event.target.closest('a[href]');
    if (!link || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const destination = Object.keys(destinations).find(key => link.href.replace(/\/$/, '') === destinations[key]);
    if (destination) { event.preventDefault(); openBrowser(destination); }
  });

  function textElement(tag, value, className) {
    const element = document.createElement(tag);
    element.textContent = value;
    if (className) element.className = className;
    return element;
  }
  // The first row of the timeline is the current job; every other mention is filled from it.
  const [company] = $('.timeline-role p').textContent.split(' · ');
  $('#browser-linkedin-role').textContent = `${$('.timeline-role h3').textContent} at ${company}`;
  all('.timeline-row').forEach(row => {
    const entry = textElement('div', '', 'profile-entry');
    entry.append(textElement('h4', $('.timeline-role h3', row).textContent), textElement('p', $('.timeline-role p', row).textContent), textElement('p', $('.timeline-date', row).textContent, 'profile-metadata'));
    $('#browser-linkedin-experience').append(entry);
  });
  all('.credential-card').forEach(card => {
    const entry = textElement('div', '', 'profile-entry');
    entry.append(textElement('h4', $('strong', card).textContent), textElement('p', $('em', card).textContent), textElement('p', $('.credential-year', card).textContent, 'profile-metadata'));
    $('#browser-linkedin-credentials').append(entry);
  });
  document.addEventListener('desktop:github', event => {
    const { profile, repos, live } = event.detail;
    githubLive = live;
    $('#browser-github-state').textContent = live ? 'Updated from the GitHub API' : 'Saved repository snapshot · Live data may be unavailable';
    if (profile) {
      $('#browser-github-bio').textContent = profile.bio || 'Digital forensics, cybersecurity, and open-source tools.';
      $('#browser-github-stats').textContent = `${profile.public_repos} repositories · ${profile.followers} followers`;
    }
    const entries = repos.slice(0, 12).map(repo => {
      const entry = textElement('article', '', 'browser-repo');
      const link = textElement('a', repo.name);
      // Only GitHub repository destinations from the public feed are linked.
      try {
        const url = new URL(repo.html_url);
        if (url.protocol === 'https:' && url.hostname === 'github.com') link.href = url.href;
      } catch {}
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      const title = document.createElement('h4');
      title.append(link);
      entry.append(title, textElement('p', repo.description || 'Open-source project on GitHub.'), textElement('p', `${repo.language || 'Repository'} · ${repo.stargazers_count || 0} stars${repo.fork ? ' · Fork' : ''}`, 'profile-metadata'));
      return entry;
    });
    $('#browser-github-repos').replaceChildren(...entries);
    if (!entries.length) $('#browser-github-state').textContent = 'No public repositories to show.';
    selectProfile(selectedProfile);
  });
})();
