// A small command interpreter for portfolio content and desktop actions.
// It has no operating-system, network-command, or JavaScript evaluation interface.
const HOME = 'C:\\Users\\Guest';
const TARGETS = ['portfolio', 'browser', 'github', 'linkedin', 'mahjongg', 'solitaire', 'mines', 'settings', 'work', 'expertise', 'experience', 'credentials', 'activity', 'contact', 'office'];
const COMMANDS = {
  help: 'help [command]       Show commands or usage for one command',
  about: 'about                Read about DaKota and his work',
  whoami: 'whoami               Show the current visitor session',
  projects: 'projects [search]    List GitHub projects; optionally filter them',
  skills: 'skills               List areas of practice',
  experience: 'experience           Read professional history',
  credentials: 'credentials          List certifications, including eCDFP',
  dir: 'dir [path]           List the portfolio files (alias: ls)',
  cd: 'cd [folder]          Change folder; cd .. goes up, cd / goes home',
  pwd: 'pwd                  Show the current folder',
  type: 'type <file>          Read a portfolio file (alias: cat)',
  open: 'open <destination>   Open an app or portfolio section',
  github: 'github               Open GitHub in the desktop browser',
  linkedin: 'linkedin             Open LinkedIn in the desktop browser',
  echo: 'echo <text>          Print text; quotes preserve spaces',
  date: 'date                 Show the current local date and time',
  color: 'color <name>         Set terminal text: green, amber, or white',
  history: 'history              Show commands from this session',
  cls: 'cls                  Clear the screen (alias: clear)',
  exit: 'exit                 Close the terminal window',
};
const ALIASES = { ls: 'dir', cat: 'type', clear: 'cls' };
const fail = text => ({ text, error: true });

function tokenize(line) {
  const args = [];
  let token = '', quote = '', started = false;
  for (const char of line) {
    if (quote) {
      if (char === quote) quote = '';
      else token += char;
      started = true;
    } else if (char === '"' || char === "'") {
      quote = char; started = true;
    } else if (/\s/.test(char)) {
      if (started) { args.push(token); token = ''; started = false; }
    } else { token += char; started = true; }
  }
  if (quote) throw new Error('Close the quotation mark and try again.');
  if (started) args.push(token);
  return args;
}

export function createTerminal(getData, now = () => new Date(), getTheme = () => 'windows') {
  let cwd = '/';
  const history = [];
  const displayPath = path => getTheme() === 'linux' ? '/home/guest' + (path === '/' ? '' : path) : HOME + (path === '/' ? '' : path.replaceAll('/', '\\'));
  function resolvePath(value = '.') {
    let path = value.replaceAll('\\', '/');
    if (/^C:\/Users\/Guest(?:\/|$)/i.test(path)) path = path.slice(HOME.length) || '/';
    else if (/^[a-z]:/i.test(path)) throw new Error('This terminal contains the portfolio files in C:\\Users\\Guest.');
    if (path === '~') path = '/';
    else if (path.startsWith('~/')) path = path.slice(1);
    if (/^\/home\/guest(?:\/|$)/i.test(path)) path = path.slice('/home/guest'.length) || '/';
    const parts = path.startsWith('/') ? [] : cwd.split('/').filter(Boolean);
    for (const part of path.split('/')) {
      if (!part || part === '.') continue;
      if (part === '..') parts.pop();
      else parts.push(part.toLowerCase());
    }
    return '/' + parts.join('/');
  }
  function files() {
    const data = getData();
    const result = new Map([
      ['/about.txt', data.about], ['/skills.txt', data.skills], ['/experience.txt', data.experience],
      ['/credentials.txt', data.credentials], ['/links.txt', data.links],
    ]);
    for (const repo of data.repos) {
      result.set(`/projects/${repo.name.toLowerCase()}.txt`, `${repo.name}\n${repo.description}\n${repo.language}\n${repo.url}\n\nSource: ${data.source}`);
    }
    return result;
  }
  function list(path) {
    if (path !== '/' && path !== '/projects') return null;
    return [...(path === '/' ? ['projects/'] : []), ...[...files().keys()].filter(key => key.slice(0, key.lastIndexOf('/')) === (path === '/' ? '' : path)).map(key => key.slice(key.lastIndexOf('/') + 1))];
  }

  function run(line) {
    const raw = line.trim();
    if (!raw) return { text: '' };
    if (raw.length > 512) return fail('Keep commands under 512 characters.');
    history.push(raw); if (history.length > 100) history.shift();
    try {
      const [input, ...args] = tokenize(raw);
      if (!input) return { text: '' };
      const command = ALIASES[input.toLowerCase()] || input.toLowerCase();
      if (!Object.hasOwn(COMMANDS, command)) return fail(`Unknown command: ${input}\nType help for the supported commands.`);
      if (['about', 'whoami', 'skills', 'experience', 'credentials', 'pwd', 'github', 'linkedin', 'date', 'history', 'cls', 'exit'].includes(command) && args.length) return fail(`Usage: ${COMMANDS[command]}`);
      if (['help', 'dir', 'cd', 'type', 'open', 'color'].includes(command) && args.length > 1) return fail(`Usage: ${COMMANDS[command]}\nUse quotes for a path containing spaces.`);
      if (command === 'help') {
        if (args.length) {
          const name = ALIASES[args[0].toLowerCase()] || args[0].toLowerCase();
          if (!Object.hasOwn(COMMANDS, name)) return fail(`No help found for ${args[0]}. Type help to list commands.`);
          return { text: COMMANDS[name] + (name === 'open' ? '\nDestinations: ' + TARGETS.join(', ') : '') };
        }
        return { text: 'DAKOTA OS / COMMAND REFERENCE\n\n' + Object.values(COMMANDS).join('\n') + '\n\nTry: dir → cd projects → dir → type <name>.txt\nArrow keys recall history. Tab completes commands and paths.\nThese commands explore this portfolio inside your browser.' };
      }
      if (['about', 'skills', 'experience', 'credentials'].includes(command)) return { text: getData()[command] };
      if (command === 'whoami') return { text: 'guest@dakota.dev\nVisitor session on DaKota LaFeber’s portfolio.\nUse about to learn about DaKota.' };
      if (command === 'pwd') return { text: displayPath(cwd) };
      if (command === 'dir') {
        const path = resolvePath(args[0]);
        const entries = list(path);
        if (!entries) return fail('Folder not found. Use dir to see available folders.');
        return { text: `Directory of ${displayPath(path)}\n\n${entries.length ? entries.join('\n') : '(empty)'}` };
      }
      if (command === 'cd') {
        if (!args.length) return { text: displayPath(cwd) };
        const path = resolvePath(args[0]);
        if (list(path) === null) return fail(`Folder not found: ${args[0]}\nUse dir to see available folders.`);
        cwd = path;
        return { text: '' };
      }
      if (command === 'type') {
        if (!args.length) return fail('Usage: type <file>. Try type about.txt.');
        const path = resolvePath(args[0]);
        const content = files().get(path);
        return content === undefined ? fail(`File not found: ${args[0]}\nUse dir to list files in this folder.`) : { text: content };
      }
      if (command === 'projects') {
        const data = getData();
        const query = args.join(' ').toLowerCase();
        const repos = data.repos.filter(repo => `${repo.name} ${repo.description} ${repo.language}`.toLowerCase().includes(query));
        return { text: `GITHUB PROJECTS · ${data.source}\n\n` + (repos.length ? repos.map(repo => `${repo.name} · ${repo.language}\n${repo.description}\n${repo.url}`).join('\n\n') : 'No projects match. Try projects without a search.') };
      }
      if (command === 'open' || command === 'github' || command === 'linkedin') {
        const target = command === 'open' ? args[0]?.toLowerCase() : command;
        if (!TARGETS.includes(target)) return fail('Usage: open <destination>\nDestinations: ' + TARGETS.join(', '));
        return { text: `Opening ${target}…`, action: 'open', target };
      }
      if (command === 'echo') return { text: args.join(' ') };
      if (command === 'date') return { text: now().toLocaleString(undefined, { dateStyle: 'full', timeStyle: 'long' }) };
      if (command === 'color') {
        const theme = args[0]?.toLowerCase();
        return ['green', 'amber', 'white'].includes(theme) ? { text: `Terminal color: ${theme}`, action: 'color', theme } : fail('Usage: color green | amber | white');
      }
      if (command === 'history') return { text: history.map((entry, index) => `${index + 1}  ${entry}`).join('\n') };
      if (command === 'cls') return { text: '', action: 'clear' };
      if (command === 'exit') return { text: 'Session window closed. Open Terminal to continue.', action: 'exit' };
    } catch (error) { return fail(error.message); }
  }

  function complete(line) {
    const match = line.match(/^(\S+)(\s+)(.*)$/);
    if (!match) {
      const candidates = [...Object.keys(COMMANDS), ...Object.keys(ALIASES)].filter(name => name.startsWith(line.toLowerCase()));
      return { value: candidates.length === 1 ? candidates[0] + ' ' : line, candidates };
    }
    const [, rawCommand, space, partial] = match;
    const command = ALIASES[rawCommand.toLowerCase()] || rawCommand.toLowerCase();
    let candidates = [];
    if (command === 'open') candidates = TARGETS;
    if (command === 'color') candidates = ['green', 'amber', 'white'];
    if (['dir', 'cd', 'type'].includes(command)) {
      const path = partial.replaceAll('\\', '/');
      const slash = path.lastIndexOf('/');
      const prefix = slash >= 0 ? path.slice(0, slash + 1) : '';
      try {
        candidates = (list(resolvePath(prefix || '.')) || []).filter(name => command !== 'cd' || name.endsWith('/')).map(name => prefix + name);
      } catch { candidates = []; }
      const filtered = candidates.filter(candidate => candidate.toLowerCase().startsWith(path.toLowerCase()));
      return { value: filtered.length === 1 ? rawCommand + space + filtered[0] : line, candidates: filtered };
    }
    candidates = candidates.filter(candidate => candidate.startsWith(partial.toLowerCase()));
    return { value: candidates.length === 1 ? rawCommand + space + candidates[0] : line, candidates };
  }
  return { run, complete, get prompt() { return getTheme() === 'linux' ? `guest@dakota:~${cwd === '/' ? '' : cwd}$` : displayPath(cwd) + '>'; }, get history() { return [...history]; } };
}
