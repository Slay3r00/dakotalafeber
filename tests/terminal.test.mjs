import test from 'node:test';
import assert from 'node:assert/strict';
import { createTerminal } from '../terminal-core.mjs';

const data = {
  about: 'DaKota LaFeber — digital forensics and security.',
  skills: 'Digital Forensics\nMobile device extraction',
  experience: 'Chief Technology Officer\nBBS Radio TV',
  credentials: 'Certified Digital Forensics Professional (eCDFP)\nINE',
  links: 'https://github.com/Slay3r00',
  source: 'LIVE FROM GITHUB API',
  repos: [{ name: 'suiteDFIR', description: 'Mobile forensics workflows', language: 'Python', url: 'https://github.com/Slay3r00/suiteDFIR' }],
};
const session = () => createTerminal(() => data, () => new Date('2026-09-06T18:30:00Z'));

test('portfolio content commands return actual supplied records', () => {
  const shell = session();
  for (const command of ['about', 'skills', 'experience', 'credentials']) assert.equal(shell.run(command).text, data[command]);
  assert.match(shell.run('projects python').text, /suiteDFIR/);
  assert.match(shell.run('projects python').text, /LIVE FROM GITHUB API/);
  assert.match(shell.run('projects impossible-filter').text, /No projects match/);
  assert.match(shell.run('whoami').text, /guest@dakota.dev/);
  assert.match(shell.run('date').text, /2026/);
});

test('browse the virtual files using Windows or Unix style paths', () => {
  const shell = session();
  assert.match(shell.run('dir').text, /projects\//);
  assert.equal(shell.run('type ABOUT.TXT').text, data.about);
  assert.equal(shell.run('cd projects').error, undefined);
  assert.equal(shell.prompt, 'C:\\Users\\Guest\\projects>');
  assert.match(shell.run('ls').text, /suitedfir.txt/);
  assert.match(shell.run('cat suiteDFIR.txt').text, /Mobile forensics workflows/);
  assert.equal(shell.run('cat ../credentials.txt').text, data.credentials);
  assert.equal(shell.run('type "C:\\Users\\Guest\\about.txt"').text, data.about);
  shell.run('cd /'); shell.run('cd ../../..');
  assert.equal(shell.run('pwd').text, 'C:\\Users\\Guest');
  assert.equal(shell.run('cd missing').error, true);
  assert.equal(shell.run('type missing.txt').error, true);
  assert.equal(shell.run('type C:\\Windows\\system.ini').error, true);
});

test('desktop launch actions are limited to supported destinations', () => {
  const shell = session();
  for (const target of ['portfolio', 'browser', 'github', 'linkedin', 'mahjongg', 'solitaire', 'mines', 'work', 'expertise', 'experience', 'credentials', 'activity', 'contact']) {
    assert.equal(shell.run(`open ${target}`).target, target);
  }
  assert.equal(shell.run('github').target, 'github');
  assert.equal(shell.run('linkedin').target, 'linkedin');
  assert.equal(shell.run('open https://example.com').error, true);
  assert.equal(shell.run('open').error, true);
  assert.equal(shell.run('exit').action, 'exit');
});

test('input parsing preserves literals and explains malformed commands', () => {
  const shell = session();
  assert.equal(shell.run('echo "hello  world"').text, 'hello  world');
  assert.equal(shell.run('echo "<img src=x onerror=alert(1)>"').text, '<img src=x onerror=alert(1)>');
  assert.equal(shell.run('echo $(whoami); exit').text, '$(whoami); exit');
  assert.equal(shell.run('echo "unfinished').error, true);
  assert.equal(shell.run('eval alert(1)').error, true);
  assert.equal(shell.run('help constructor').error, true);
  assert.equal(shell.run('cd projects extra').error, true);
  assert.equal(shell.run('x'.repeat(513)).error, true);
  assert.deepEqual(shell.run('  '), { text: '' });
});

test('history, colors, and clearing retain session state correctly', () => {
  const shell = session();
  assert.equal(shell.run('color amber').theme, 'amber');
  assert.equal(shell.run('color blue').error, true);
  shell.run('cd projects');
  assert.equal(shell.run('clear').action, 'clear');
  assert.equal(shell.prompt, 'C:\\Users\\Guest\\projects>');
  assert.match(shell.run('history').text, /cd projects/);
  for (let n = 0; n < 120; n++) shell.run(`echo ${n}`);
  assert.equal(shell.history.length, 100);
  const copy = shell.history; copy.length = 0;
  assert.equal(shell.history.length, 100);
});

test('completion follows command arguments and the current folder', () => {
  const shell = session();
  assert.equal(shell.complete('cre').value, 'credentials ');
  assert.equal(shell.complete('open lin').value, 'open linkedin');
  assert.equal(shell.complete('color am').value, 'color amber');
  assert.equal(shell.complete('cd proj').value, 'cd projects/');
  assert.equal(shell.complete('type cre').value, 'type credentials.txt');
  shell.run('cd projects');
  assert.equal(shell.complete('cat su').value, 'cat suitedfir.txt');
  assert.equal(shell.complete('cat ../abo').value, 'cat ../about.txt');
  assert.deepEqual(shell.complete('not-a-command').candidates, []);
});
