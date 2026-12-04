export function pickLockSize(ctx) {
  const max = (Math.floor(ctx.rng() * 189) + 12) * 10;
  return max;
}

const keys = 'C ⌫ ÷ 7 8 9 × 4 5 6 − 1 2 3 + 0 ='.split(' ');
const operators = { '+': '+', '−': '-', '×': '*', '÷': '/' };

function evaluate(input) {
  const source = input.replace(/[−×÷]/g, symbol => operators[symbol]);
  if (source.length > 512 || !/^[0-9+\-*/().\s]+$/.test(source)) throw Error();
  const tokens = source.match(/\d+(?:\.\d*)?|\.\d+|[^\s]/g) || [];
  let i = 0;
  function operand() {
    const token = tokens[i++];
    if (token === '-') return -operand();
    if (token === '+') return operand();
    if (token === '(') {
      const result = expression();
      if (tokens[i++] !== ')') throw Error();
      return result;
    }
    if (!Number.isFinite(Number(token))) throw Error();
    return Number(token);
  }
  const precedence = { '+': 1, '-': 1, '*': 2, '/': 2 };
  function expression(minimum = 1) {
    let value = operand();
    while (precedence[tokens[i]] >= minimum) {
      const op = tokens[i++];
      const right = expression(precedence[op] + 1);
      if (op === '+') value += right;
      else if (op === '-') value -= right;
      else if (op === '*') value *= right;
      else value /= right;
    }
    return value;
  }
  const value = expression();
  if (i !== tokens.length || !Number.isFinite(value)) throw Error();
  return Number(value.toPrecision(14)).toLocaleString('en-US', { useGrouping: false, maximumSignificantDigits: 14 });
}

function scratchpad(find, options) {
  const display = find('.scratch input');
  const keypad = find('.keypad');
  const error = find('.calc-error');
  function press(key) {
    error.textContent = '';
    if (key in operators || key === '=' || key === 'C') {
      for (const button of keypad.children) {
        button.classList.toggle('is-active', key in operators && button.textContent === key);
      }
    }
    if (key === 'C') display.value = '';
    else if (key === '=') {
      try { display.value = evaluate(display.value); display.setSelectionRange(display.value.length, display.value.length); }
      catch { error.textContent = 'Check your numbers and signs. You cannot divide by zero.'; }
    } else {
      let start = display.selectionStart, end = display.selectionEnd;
      if (key === '⌫' && start === end) start = Math.max(0, start - 1);
      const text = key === '⌫' ? '' : key in operators ? ' ' + key + ' ' : key;
      display.setRangeText(text, start, end, 'end');
    }
  }
  keypad.addEventListener('click', event => {
    if (event.target.matches('button')) { press(event.target.textContent); display.focus(); }
  }, options);
  display.addEventListener('keydown', event => {
    event.stopPropagation();
    if (event.key === 'Enter' || event.key === 'Escape') {
      event.preventDefault();
      press(event.key === 'Enter' ? '=' : 'C');
    }
  }, options);
  display.addEventListener('input', () => { error.textContent = ''; }, options);
  return () => press('C');
}

function vaultDrawing() {
  return `<svg viewBox="0 0 250 190" class="vault" aria-hidden="true">
    <defs><pattern id="ticks" width="7" height="6" patternUnits="userSpaceOnUse">
      <path d="M1 0v4" stroke="currentColor"/></pattern></defs>
    <g fill="none" stroke="currentColor">
      <path opacity=".35" stroke-dasharray="4 5" d="M5 91h240M125 5v160"/>
      <rect x="45" y="20" width="160" height="142" rx="9"/>
      <rect x="53" y="28" width="144" height="126" rx="6" opacity=".55"/>
      <g fill="currentColor"><circle cx="61" cy="36" r="2"/><circle cx="189" cy="36" r="2"/>
        <circle cx="61" cy="146" r="2"/><circle cx="189" cy="146" r="2"/></g>
      <path d="M40 52h12v23H40zM40 108h12v23H40z" fill="#101F30"/>
      <circle cx="125" cy="90" r="48"/><circle cx="125" cy="90" r="43" stroke-dasharray="1 4"/>
      <circle cx="125" cy="90" r="36"/><circle cx="125" cy="90" r="10"/>
      <g stroke-width="5" stroke-linecap="round"><path d="M125 79V60m9 35 18 10m-36-10-18 10"/></g>
      <path opacity=".6" d="M45 170v10m160-10v10M45 175h160"/>
      <path d="M47 172h156v6H47z" fill="url(#ticks)" stroke="none"/>
    </g></svg>`;
}

const binarySearch = {
  id: 'binary-search',
  title: 'The Combination Vault',
  algoName: 'Binary Search',
  analogy: 'Crack a numeric security lock. Find the combination before you run out of guesses.',
  takeaway: {
    rule: 'Guess the middle number. Each clue cuts the pile in half.',
    breaksWhen: "This only works if numbers stay in order and clues give direction. Break either rule below."
  },
  mount(container, ctx) {
    const max = pickLockSize(ctx);
    const maxGuesses = Math.floor(Math.log2(max)) + 1;
    const label = max.toLocaleString('en-US');
    // Reserve the original lock's tie draws before making the seed's mixed row.
    const ties = Array.from({length: maxGuesses}, () => ctx.rng() >= 0.5);
    const draw = (start, span) => start + Math.floor(ctx.rng() * span);
    const pair = (low, high) => ctx.rng() < 0.5 ? [low, high] : [high, low];
    const left = pair(draw(1, 25), draw(100, 70));
    const right = pair(draw(26, 25), draw(170, 70));
    const extras = [draw(51, 30), draw(240, 90)];
    for (const value of extras) {
      const side = ctx.rng() < 0.5 ? left : right;
      side.splice(draw(0, side.length + 1), 0, value);
    }
    const mixed = [...left, 84, ...right];
    const controller = new AbortController();
    const options = { signal: controller.signal };
    container.innerHTML = `
      <p class="feedback strip" role="status"></p>
      <div class="workspace"><div class="vault-stage card"><section class="lock">
        <div class="blueprint">${vaultDrawing()}</div>
        <div class="readout">
          <h2>Possible range</h2>
          <strong class="range"></strong>
          <div class="track" aria-hidden="true"><i></i></div>
          <div class="scale"><span>1</span><span>${label}</span></div>
        </div>
      </section>
      <section class="console">
        <div class="row"><label for="guess">Enter combination</label><strong class="budget"></strong></div>
        <form novalidate><input id="guess" type="number" inputmode="numeric" step="1" autocomplete="off" required>
          <button class="primary" type="submit">Test</button><button type="button" class="reset">Reset</button></form>

        <details class="scratch"><summary>Calc</summary>
          <input type="text" maxlength="512" placeholder="0" aria-label="Calculator display" autocomplete="off" spellcheck="false"><small class="calc-error" role="status"></small>
          <div class="keypad">${keys.map(key => `<button type="button">${key}</button>`).join('')}</div>
        </details>
      </section>
      </div><aside class="side"><section class="history card"><h2>Guess Log</h2>
        <p class="empty">No guesses yet.</p><ol class="chips" aria-label="Guess history"></ol>
      </section>
      <section class="result card" hidden></section>
      <section class="sandbox card" hidden>
        <h2>Test the Assumption</h2>
        <div class="test-tabs" aria-label="Choose a test" role="group">
          <button data-test="sensor" aria-pressed="true">Broken Sensor</button>
          <button data-test="mixed" aria-pressed="false">Mixed Order</button>
        </div>
        <div class="experiment">
          <p>This lock only says Wrong. Try 3 numbers.</p>
          <label for="trial">Combination (1–${label})</label>
          <form class="trial-form"><input id="trial" type="number" min="1" max="${max}" required><button>Check</button></form>
          <ol class="chips eliminated" aria-label="Numbers crossed off"></ol>
          <p class="trial-result" role="status"></p>
          <p class="trial-note" hidden>3 guesses only crossed off 3 numbers out of ${label} (${(max - 3).toLocaleString('en-US')} left). Without Too High or Too Low clues, you have to check options one by one.</p>
        </div>
        <div class="mixed" hidden>
          <p>Find 84 in this mixed-up row. Pick 3 boxes.</p>
          <div class="mixed-row"></div><p class="mixed-note" role="status"></p>
        </div>
      </section></aside></div>`;

    const find = selector => container.querySelector(selector);
    const input = find('#guess');
    const trial = find('#trial');
    const eliminated = new Set();
    const clearCalculator = scratchpad(find, options);
    const picked = new Set();
    function selectTest(test) {
      find('.experiment').hidden = test !== 'sensor';
      find('.mixed').hidden = test !== 'mixed';
      for (const button of find('.test-tabs').children) {
        button.setAttribute('aria-pressed', String(button.dataset.test === test));
      }
    }
    find('.test-tabs').addEventListener('click', event => {
      if (event.target.dataset.test) selectTest(event.target.dataset.test);
    }, options);
    find('.mixed-row').addEventListener('click', event => {
      const button = event.target.closest('button');
      if (!button || button.disabled) return;
      const index = Number(button.dataset.index);
      const value = mixed[index];
      picked.add(index);
      const done = value === 84 || picked.size === 3;
      for (const box of find('.mixed-row').children) {
        const i = Number(box.dataset.index);
        if (done || picked.has(i)) {
          box.disabled = true;
          box.textContent = mixed[i];
          box.setAttribute('aria-label', `Box ${i + 1}: ${mixed[i]}`);
        }
      }
      find('.mixed-note').textContent = done
        ? 'Because the row is mixed up, a Too High or Too Low clue cannot rule out either side.'
        : `${value} is too ${value > 84 ? 'high' : 'low'}, but the row is out of order. 84 could be left or right.`;
    }, options);
    find('.trial-form').addEventListener('submit', event => {
      event.preventDefault();
      const value = trial.valueAsNumber;
      if (!trial.validity.valid || eliminated.size === 3) return;
      if (eliminated.has(value)) {
        find('.trial-result').textContent = `${value} is already crossed off. Try another number.`;
        return;
      }
      eliminated.add(value);
      find('.eliminated').insertAdjacentHTML('beforeend', `<li><s>${value}</s></li>`);
      find('.trial-result').textContent = `Wrong. Crossed off: ${eliminated.size} of ${label}.`;
      trial.value = '';
      if (eliminated.size === 3) {
        trial.disabled = find('.trial-form button').disabled = true;
        find('.trial-note').hidden = false;
      } else trial.focus();
    }, options);
    const feedback = find('.feedback');
    // Rewind tie decisions on Reset without changing the shell's RNG contract.
    const guesses = [];
    let tieIndex, low, high, finished;

    function render() {
      find('.range').textContent = low === high ? low : low + ' – ' + high.toLocaleString('en-US');
      const bar = find('.track i');
      bar.style.left = (low - 1) / max * 100 + '%';
      bar.style.width = (high - low + 1) / max * 100 + '%';
      find('.budget').textContent = (maxGuesses - guesses.length) + (maxGuesses - guesses.length === 1 ? ' try left' : ' tries left');
      input.min = low;
      input.max = high;
      input.placeholder = low === high ? String(low) : low + '–' + high;
      input.disabled = find('.primary').disabled = finished;
      find('.empty').hidden = guesses.length !== 0;
    }

    function reset() {
      low = 1;
      high = max;
      guesses.length = tieIndex = 0;
      finished = false;
      find('.history ol').replaceChildren();
      find('.sandbox').hidden = find('.trial-note').hidden = true;
      selectTest('sensor');
      picked.clear();
      find('.mixed-note').textContent = '';
      find('.mixed-row').innerHTML = mixed.map((_, i) =>
        `<button data-index="${i}" aria-label="Box ${i + 1}">?</button>`).join('');
      trial.disabled = find('.trial-form button').disabled = false;
      eliminated.clear();
      find('.eliminated').replaceChildren();
      find('.trial-result').textContent = trial.value = '';
      clearCalculator();
      find('.result').hidden = true;
      feedback.textContent = 'Lock ready. Enter a number to test it.';
      feedback.className = 'feedback strip';
      input.value = '';
      render();
    }

    function guess(event) {
      event.preventDefault();
      if (finished) return;
      const value = input.valueAsNumber;
      if (!Number.isInteger(value) || value < low || value > high) {
        feedback.className = 'feedback strip err';
        feedback.textContent = `Enter a whole number from ${low} to ${high}.`;
        ctx.sfx.error();
        input.focus();
        return;
      }
      const lowBefore = low, highBefore = high;
      const count = highBefore - lowBefore + 1;
      const chip = document.createElement('li');
      const solved = low === high;
      let result;
      if (solved) {
        result = 'Unlocked';
        chip.className = 'solved';
      } else {
        const below = value - low;
        const above = high - value;
        let keepAbove = above > below;
        if (above === below) {
          keepAbove = ties[tieIndex++];
        }
        if (keepAbove) low = value + 1;
        else high = value - 1;
        result = keepAbove ? 'Too Low' : 'Too High';
      }
      chip.textContent = value + ' · ' + result;
      find('.history ol').append(chip);
      const keptAfter = solved ? 0 : high - low + 1;
      const keptRatio = keptAfter / count;
      guesses.push({ guess: value, lowBefore, highBefore, keptAfter, optimalKept: Math.floor(count / 2), keptRatio });
      finished = solved || guesses.length === maxGuesses;
      input.value = '';
      render();
      if (solved) {
        feedback.className = 'feedback strip ok';
        feedback.textContent = 'Vault unlocked. Combination: ' + value + '.';
        ctx.sfx.success();
        find('.sandbox').hidden = false;
        const resultBox = find('.result');
        resultBox.innerHTML = `<h2>${binarySearch.algoName}</h2><p>${binarySearch.takeaway.rule} ${binarySearch.takeaway.breaksWhen}</p>`;
        resultBox.hidden = false;
        ctx.onComplete();
      } else if (finished) {
        feedback.className = 'feedback strip err';
        const smallest = guesses.reduce((a, b) => b.keptRatio > a.keptRatio ? b : a);
        const oldSize = smallest.highBefore - smallest.lowBefore + 1;
        feedback.textContent = `Vault locked. Smallest cut: Guess #${guesses.indexOf(smallest) + 1} (${smallest.guess} in ${smallest.lowBefore}–${smallest.highBefore}) eliminated ${oldSize - smallest.keptAfter} of ${oldSize} numbers.`;
        find('.result').textContent = feedback.textContent;
        find('.result').hidden = false;
        feedback.textContent = 'Vault locked. No tries left.';
        ctx.sfx.error();
      } else {
        feedback.className = 'feedback strip';
        if (count > 4 && keptRatio > 0.65) {
          const cutPct = Number(((count - keptAfter) * 100 / count).toFixed(1));
          feedback.textContent = `${value} · ${result}. Cut ${cutPct}% of remaining range (${keptAfter} left).`;
        } else {
          feedback.textContent = `${value} · ${result}. Remaining range: ${low}–${high}.`;
        }
        ctx.sfx.click();
        input.focus();
      }
    }

    find('.console form').addEventListener('submit', guess, options);
    find('.reset').addEventListener('click', () => {
      reset();
      ctx.sfx.click();
      input.focus();
    }, options);
    reset();
    return () => controller.abort();
  }
};

export default binarySearch;
