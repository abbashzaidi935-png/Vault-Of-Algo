import { CHAMBERS } from './registry.js';
import { deriveChamberSeed, mulberry32 } from './rng.js';
import { pickLockSize } from './chambers/binary-search.js';
import { audio, toggleMute } from './audio.js';

const $ = selector => document.querySelector(selector);
const url = new URL(location.href);
const params = url.searchParams;
const freshSeed = () => crypto.getRandomValues(new Uint32Array(1))[0];
const rawSeed = params.get('seed');
let seed = /^-?\d+$/.test(rawSeed) ? Number(BigInt.asUintN(32, BigInt(rawSeed))) : 184;
const ids = params.get('chambers')?.split(',').map(id => id.trim());
const chambers = CHAMBERS.filter(chamber => !ids || ids.includes(chamber.id));
const cleared = new Set();
let active;
let cleanup = () => {};
let copyVersion = 0;

const suggestion = $('.request');
suggestion.classList.add('suggest-link');
suggestion.textContent = 'Suggest an algorithm ↗';
suggestion.href = 'https://github.com/abbashzaidi935-png/vault-of-algo/issues/new?title=Algorithm+Idea:+&labels=algorithm-request&body=(Optional+fields.+Just+the+algorithm+name+is+plenty.+Ideas+are+logged+for+future+updates.)%0A%0AAlgorithm+name:%0ACourse+%2F+topic+(optional):%0ASuggested+real-world+analogy+(optional):';

const bugReport = document.createElement('a');
bugReport.className = 'bug-link';
bugReport.textContent = 'Report a bug ↗';
bugReport.href = 'https://github.com/abbashzaidi935-png/vault-of-algo/issues/new?title=Bug+Report:+&labels=bug&body=What+happened:%0ASeed+%2F+URL+(optional):';
suggestion.after(bugReport);

function lockSizeForSeed(runSeed) {
  return pickLockSize({ rng: mulberry32(deriveChamberSeed(runSeed, 'binary-search')) });
}

function nextRunSeed() {
  const currentSize = lockSizeForSeed(seed);
  const start = freshSeed();
  for (let offset = 0; offset < 50; offset++) {
    const candidate = (start + offset) >>> 0;
    if (lockSizeForSeed(candidate) !== currentSize) return candidate;
  }
  // Seeds 0 and 1 select different sizes.
  return currentSize === lockSizeForSeed(0) ? 1 : 0;
}

function writeSeed() {
  params.set('seed', seed);
  history.replaceState(history.state, '', url);
  $('#seed').value = seed;
  copyVersion++;
  $('#copy').textContent = 'Copy Link';
  $('#copy-status').textContent = '';
}

function navigation() {
  const buttons = chambers.map(chamber => {
    const button = document.createElement('button');
    button.textContent = (CHAMBERS.indexOf(chamber) + 1) + '. ' + chamber.title.replace(/^The /, '');
    if (chamber === active) button.setAttribute('aria-current', 'page');
    if (cleared.has(chamber.id)) button.append(' ✓');
    button.onclick = () => {
      if (active === chamber) return;
      audio.click();
      openChamber(chamber);
    };
    return button;
  });
  $('nav').replaceChildren(...buttons);
}

function openChamber(chamber) {
  cleanup();
  active = chamber;
  const board = $('#board');
  board.replaceChildren();
  board.className = chamber?.id || '';
  navigation();
  if (!chamber) {
    $('h1').textContent = 'No matching chambers';
    $('#analogy').textContent = 'Remove the chambers filter from the URL to open all chambers.';
    return;
  }
  $('#chamber-number').textContent = 'Chamber / ' + String(CHAMBERS.indexOf(chamber) + 1).padStart(2, '0');
  $('h1').textContent = chamber.title;
  const size = lockSizeForSeed(seed);
  $('#analogy').textContent = chamber.id === 'binary-search'
    ? `Crack the 1 to ${size.toLocaleString('en-US')} lock in ${Math.floor(Math.log2(size)) + 1} tries. Your sensor reads Too High or Too Low.`
    : chamber.analogy;
  cleanup = chamber.mount(board, {
    rng: mulberry32(deriveChamberSeed(seed, chamber.id)), audio, sfx: audio,
    onComplete() {
      cleared.add(chamber.id);
      navigation();
    }
  });
}

function startRun(next) {
  cleanup();
  cleanup = () => {};
  seed = next;
  cleared.clear();
  writeSeed();
  audio.click();
  openChamber(active);
}
$('#new-seed').onclick = () => startRun(nextRunSeed());
$('#seed-form').onsubmit = event => {
  event.preventDefault();
  startRun(Number(BigInt.asUintN(32, BigInt($('#seed').value))));
};
$('#copy').onclick = async () => {
  const version = ++copyVersion;
  try {
    await navigator.clipboard.writeText(url.href);
    if (version !== copyVersion) return;
    $('#copy').textContent = 'Copied ✓';
    $('#copy-status').textContent = 'Link copied.';
  } catch {
    if (version === copyVersion) $('#copy-status').textContent = 'Copy the URL from your address bar.';
  }
};
$('#mute').onclick = () => {
  const muted = toggleMute();
  $('#mute').setAttribute('aria-pressed', String(!muted));
  $('#mute').textContent = muted ? 'Sound: Off' : 'Sound: On';
  if (!muted) audio.click();
};
writeSeed();
openChamber(chambers[0]);
