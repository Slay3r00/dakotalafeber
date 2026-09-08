import { createTerminal } from './terminal-core.mjs?v=desktop-themes1';

const app = document.getElementById('terminal-app');
const form = document.getElementById('terminal-form');
const input = document.getElementById('terminal-input');
const output = document.getElementById('terminal-output');
const surface = document.getElementById('terminal-surface');
const promptLabel = document.getElementById('terminal-prompt-label');
const status = document.getElementById('terminal-session-state');
const text = (selector, root = document) => {
  const element = root.querySelector(selector);
  return element ? [...element.childNodes].map(node => node.nodeName === 'BR' ? ' ' : node.textContent).join('').replace(/\s+/g, ' ').trim() : '';
};
const all = selector => [...document.querySelectorAll(selector)];

function getData() {
  return {
    about: `DaKota LaFeber\nChief Technology Officer · BBS Radio TV\nHouston, Texas\n\n${text('.hero-intro')}\n\n${text('.manifesto-note')}`,
    skills: all('.expertise-card').map(card => `${text('h3', card)}\n${[...card.querySelectorAll('li')].map(item => '  • ' + item.textContent.trim()).join('\n')}`).join('\n\n'),
    experience: all('.timeline-row').map(row => `${text('.timeline-role h3', row)}\n${text('.timeline-role p', row)}\n${text('.timeline-date', row)}\n${text('.timeline-detail p', row)}`).join('\n\n'),
    credentials: all('.credential-card').map(card => `${text('strong', card)}${card.dataset.credential === 'ecdfp' ? ' (eCDFP)' : ''}\n${text('em', card)} · ${text('.credential-year', card)}`).join('\n\n'),
    links: 'Portfolio: https://dakotalafeber.dev\nGitHub: https://github.com/Slay3r00\nLinkedIn: https://www.linkedin.com/in/dakota-lafeber2\n\nUse open portfolio, github, or linkedin to open a desktop app.',
    source: text('#api-status') || 'Loading GitHub data',
    repos: all('#repo-grid .repo-card').map(card => ({ name: text('h3', card), description: text('p', card), language: text('.repo-meta span', card), url: card.href })),
  };
}

const terminal = createTerminal(getData, undefined, () => window.desktopPreferences?.get().theme || 'windows');
function syncDesktopTheme() {
  promptLabel.textContent = terminal.prompt;
  const welcome = output.querySelector('.terminal-welcome strong');
  if (welcome) welcome.textContent = window.desktopPreferences?.get().theme === 'linux' ? 'DaKota Linux · Portfolio shell' : 'DaKota OS [Version 1999.1]';
}
document.addEventListener('desktop:preferences', syncDesktopTheme);
syncDesktopTheme();
let historyIndex = 0;
let draft = '';
function scrollToPrompt() { surface.scrollTop = surface.scrollHeight; }
function focusInput() { input.focus({ preventScroll: true }); scrollToPrompt(); }
function appendEntry(command, result = '', error = false, prompt = terminal.prompt) {
  const entry = document.createElement('div');
  entry.className = 'terminal-entry';
  if (command != null) {
    const echo = document.createElement('div');
    echo.className = 'terminal-echo';
    echo.textContent = `${prompt} ${command}`;
    entry.append(echo);
  }
  if (result) {
    const body = document.createElement('pre');
    body.className = `terminal-result${error ? ' error' : ''}`;
    body.textContent = result;
    entry.append(body);
  }
  output.append(entry);
  // Bound the session's scrollback without storing visitors' input on disk.
  while (output.children.length > 120) output.firstElementChild.remove();
}

function runCommand(command) {
  const line = command.trim();
  if (!line) return focusInput();
  const prompt = terminal.prompt;
  const result = terminal.run(line);
  if (result.action === 'clear') output.replaceChildren();
  else appendEntry(line, result.text, result.error, prompt);
  input.value = '';
  draft = '';
  historyIndex = terminal.history.length;
  promptLabel.textContent = terminal.prompt;
  status.textContent = result.error ? 'Command not completed' : 'Ready';
  if (result.action === 'color') {
    app.dataset.color = result.theme;
    try { localStorage.setItem('dakota-terminal-color', result.theme); } catch {}
  }
  scrollToPrompt();
  if (result.action === 'open') document.dispatchEvent(new CustomEvent('desktop:launch', { detail: { target: result.target } }));
  else if (result.action === 'exit') document.dispatchEvent(new CustomEvent('desktop:terminal-exit'));
  else focusInput();
}

try {
  const savedColor = localStorage.getItem('dakota-terminal-color');
  if (['green', 'amber', 'white'].includes(savedColor)) app.dataset.color = savedColor;
} catch {}

form.addEventListener('submit', event => { event.preventDefault(); runCommand(input.value); });
all('[data-terminal-command]').forEach(button => button.addEventListener('click', () => runCommand(button.dataset.terminalCommand)));
document.addEventListener('desktop:opened', event => { if (event.detail.app === 'terminal-app') focusInput(); });
// Also focus if the app was opened while the module was still downloading.
if (!app.inert) focusInput();

input.addEventListener('keydown', event => {
  if (event.isComposing) return;
  if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
    event.preventDefault();
    const entries = terminal.history;
    if (historyIndex === entries.length) draft = input.value;
    historyIndex = Math.max(0, Math.min(entries.length, historyIndex + (event.key === 'ArrowUp' ? -1 : 1)));
    input.value = historyIndex === entries.length ? draft : entries[historyIndex];
    input.setSelectionRange(input.value.length, input.value.length);
  } else if (event.key === 'Tab' && !event.shiftKey) {
    // An empty input allows normal Tab navigation out of the terminal.
    if (!input.value || input.selectionStart !== input.value.length || input.selectionEnd !== input.value.length) return;
    const result = terminal.complete(input.value);
    if (!result.candidates.length) return;
    event.preventDefault();
    if (result.value !== input.value) input.value = result.value;
    else appendEntry(null, result.candidates.join('  '));
    status.textContent = result.candidates.length === 1 ? 'Completed' : `${result.candidates.length} matches`;
    scrollToPrompt();
  } else if (event.ctrlKey && event.key.toLowerCase() === 'l') {
    event.preventDefault(); output.replaceChildren(); status.textContent = 'Screen cleared';
  } else if (event.ctrlKey && event.key.toLowerCase() === 'c' && input.selectionStart === input.selectionEnd) {
    event.preventDefault(); appendEntry(input.value + '^C'); input.value = ''; draft = ''; historyIndex = terminal.history.length; status.textContent = 'Input canceled'; scrollToPrompt();
  }
});
