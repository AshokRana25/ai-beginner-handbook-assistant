// Interactive "AI playground" on the home page: three small, self-contained demos of core ideas.
// Everything here is an illustration computed in the browser; no model or network calls are made.
import { icon } from './icons.js';
import { esc } from './utils.js';

const TABS = [
  ['tokens', 'Tokens', 'type'],
  ['temperature', 'Temperature', 'thermometer'],
  ['embeddings', 'Embeddings', 'orbit']
];

const SAMPLE_TEXT = 'Large language models read text as tokens, not words!';

// Rough illustration of sub-word tokenization: words and punctuation, long words split into chunks.
export function approxTokens(text) {
  const pieces = String(text).match(/\s*[\p{L}\p{N}']+|\s*[^\s\p{L}\p{N}]/gu) ?? [];
  const out = [];
  for (const piece of pieces) {
    const lead = piece.match(/^\s*/)[0];
    const word = piece.slice(lead.length);
    if (word.length <= 6) { out.push(piece); continue; }
    // Split into roughly equal chunks of about four characters.
    const parts = Math.ceil(word.length / 4);
    const size = Math.ceil(word.length / parts);
    for (let i = 0; i < word.length; i += size) out.push((i === 0 ? lead : '') + word.slice(i, i + size));
  }
  return out;
}

const NEXT = { prompt: 'The robot opened the door and saw a', words: [['cat', 2.2], ['garden', 1.9], ['staircase', 1.4], ['light', 1.2], ['dragon', 0.3], ['spreadsheet', -0.6]] };

export function softmax(logits, temperature) {
  if (temperature <= 0) {
    const max = Math.max(...logits);
    return logits.map(l => (l === max ? 1 : 0));
  }
  const scaled = logits.map(l => l / temperature);
  const max = Math.max(...scaled);
  const exps = scaled.map(s => Math.exp(s - max));
  const sum = exps.reduce((a, b) => a + b, 0);
  return exps.map(e => e / sum);
}

// Hand-made 4-feature vectors (animal, food, transport, money) and 2D positions for drawing.
const WORDS = [
  ['cat', [0.95, 0.05, 0, 0], [16, 22]], ['kitten', [0.9, 0.1, 0, 0], [24, 14]], ['dog', [0.92, 0.08, 0.05, 0], [12, 34]],
  ['puppy', [0.88, 0.12, 0, 0], [26, 30]], ['apple', [0.05, 0.95, 0, 0.1], [72, 18]], ['banana', [0.1, 0.92, 0, 0], [84, 26]],
  ['bakery', [0, 0.75, 0.05, 0.45], [70, 36]], ['car', [0, 0, 0.95, 0.15], [20, 76]], ['bus', [0, 0, 0.92, 0.1], [32, 86]],
  ['bicycle', [0.05, 0, 0.88, 0], [12, 88]], ['invoice', [0, 0.05, 0.05, 0.95], [78, 78]], ['refund', [0, 0.05, 0, 0.92], [88, 70]],
  ['ticket', [0, 0, 0.55, 0.7], [56, 72]]
];

export function cosine(a, b) {
  const dot = a.reduce((s, v, i) => s + v * b[i], 0);
  const norm = v => Math.sqrt(v.reduce((s, x) => s + x * x, 0));
  return dot / (norm(a) * norm(b));
}

function tokensPanel() {
  return `<label class="pg-label" for="pg-text">Type or paste any text</label>
    <textarea id="pg-text" class="pg-input" rows="2" maxlength="400" spellcheck="false">${esc(SAMPLE_TEXT)}</textarea>
    <div class="pg-tokens" id="pg-tokens" aria-live="polite"></div>
    <p class="pg-stats" id="pg-token-stats"></p>
    <p class="pg-note">${icon('lightbulb', 15)} Illustration only. Real tokenizers learn their splits from data, so counts differ by model. A common rule of thumb for English is about 4 characters per token.</p>`;
}

function temperaturePanel() {
  return `<p class="pg-prompt">“${esc(NEXT.prompt)} <span class="pg-blank" id="pg-pick">___</span>”</p>
    <div class="pg-slider"><label for="pg-temp">Temperature <output id="pg-temp-out" for="pg-temp">1.0</output></label>
      <input id="pg-temp" type="range" min="0" max="2" step="0.1" value="1"></div>
    <ul class="pg-bars" id="pg-bars" aria-label="Next-word probabilities"></ul>
    <div class="pg-actions"><button type="button" class="btn btn-primary btn-sm" data-sample>${icon('dices', 16)} Sample next word</button>
      <button type="button" class="btn btn-secondary btn-sm" data-sample-many>Sample 20 times</button></div>
    <p class="pg-stats" id="pg-temp-msg" aria-live="polite"></p>`;
}

function embeddingsPanel() {
  return `<p class="pg-label" id="pg-emb-label">Pick a word to see its nearest neighbours</p>
    <div class="pg-emb">
      <svg class="pg-map" viewBox="0 0 100 100" role="img" aria-labelledby="pg-emb-label"><g id="pg-lines"></g>${WORDS.map(([w, , [x, y]]) =>
        `<g class="pg-dot" data-word="${w}"><circle cx="${x}" cy="${y}" r="2.2"/><text x="${x}" y="${y - 3.6}" text-anchor="middle">${w}</text></g>`).join('')}</svg>
      <div class="pg-word-list" role="group" aria-label="Words">${WORDS.map(([w], i) => `<button type="button" class="chip pg-word" data-word="${w}" aria-pressed="${i === 0}">${w}</button>`).join('')}</div>
    </div>
    <ol class="pg-neighbours" id="pg-neighbours" aria-live="polite"></ol>
    <p class="pg-note">${icon('lightbulb', 15)} Real embeddings have hundreds or thousands of dimensions. These toy vectors have four, but similarity is still computed with cosine similarity.</p>`;
}

export function playgroundHtml() {
  return `<section class="playground card" aria-labelledby="pg-title">
    <div class="pg-head"><span class="pg-badge">${icon('zap', 14)} Try it</span><h2 id="pg-title">AI playground</h2></div>
    <div class="pg-tabs" role="tablist" aria-label="Playground demos">${TABS.map(([id, label, ic], i) =>
      `<button type="button" role="tab" id="pg-tab-${id}" aria-controls="pg-panel-${id}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}">${icon(ic, 16)} ${label}</button>`).join('')}</div>
    <div role="tabpanel" id="pg-panel-tokens" aria-labelledby="pg-tab-tokens" class="pg-panel">${tokensPanel()}</div>
    <div role="tabpanel" id="pg-panel-temperature" aria-labelledby="pg-tab-temperature" class="pg-panel" hidden>${temperaturePanel()}</div>
    <div role="tabpanel" id="pg-panel-embeddings" aria-labelledby="pg-tab-embeddings" class="pg-panel" hidden>${embeddingsPanel()}</div>
  </section>`;
}

export function mountPlayground(root) {
  const pg = root.querySelector('.playground');
  if (!pg) return () => {};
  const tabs = [...pg.querySelectorAll('[role="tab"]')];
  const select = tab => {
    tabs.forEach(t => {
      const on = t === tab;
      t.setAttribute('aria-selected', on);
      t.tabIndex = on ? 0 : -1;
      pg.querySelector(`#${t.getAttribute('aria-controls')}`).hidden = !on;
    });
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => select(t));
    t.addEventListener('keydown', e => {
      const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (!step) return;
      e.preventDefault();
      const next = tabs[(i + step + tabs.length) % tabs.length];
      select(next);
      next.focus();
    });
  });

  // Tokens
  const text = pg.querySelector('#pg-text');
  const tokensOut = pg.querySelector('#pg-tokens');
  const tokenStats = pg.querySelector('#pg-token-stats');
  const renderTokens = () => {
    const toks = approxTokens(text.value);
    tokensOut.innerHTML = toks.map((t, i) => `<span class="tok tok-${i % 5}">${esc(t.replace(/^\s+/, '␣'))}</span>`).join('');
    tokenStats.textContent = `${text.value.length} characters · about ${toks.length} tokens`;
  };
  text.addEventListener('input', renderTokens);
  renderTokens();

  // Temperature
  const temp = pg.querySelector('#pg-temp');
  const tempOut = pg.querySelector('#pg-temp-out');
  const bars = pg.querySelector('#pg-bars');
  const msg = pg.querySelector('#pg-temp-msg');
  const pick = pg.querySelector('#pg-pick');
  const probs = () => softmax(NEXT.words.map(w => w[1]), Number(temp.value));
  const renderBars = () => {
    const t = Number(temp.value);
    tempOut.textContent = t.toFixed(1);
    bars.innerHTML = probs().map((p, i) => `<li><span class="pg-word-label">${NEXT.words[i][0]}</span><span class="pg-bar"><span style="width:${(p * 100).toFixed(1)}%"></span></span><span class="pg-pct">${(p * 100).toFixed(0)}%</span></li>`).join('');
    msg.textContent = t === 0 ? 'Temperature 0 always picks the most likely word.' : t < 0.6 ? 'Low temperature: output is focused and repetitive.' : t > 1.4 ? 'High temperature: unlikely words appear more often, and output gets more random.' : 'Moderate temperature: mostly likely words, with some variety.';
  };
  const draw = () => {
    const p = probs();
    let r = Math.random();
    for (let i = 0; i < p.length; i++) { r -= p[i]; if (r <= 0) return NEXT.words[i][0]; }
    return NEXT.words[p.length - 1][0];
  };
  temp.addEventListener('input', renderBars);
  pg.querySelector('[data-sample]').addEventListener('click', () => {
    const w = draw();
    pick.textContent = w;
    pick.classList.remove('pop');
    void pick.offsetWidth;
    pick.classList.add('pop');
  });
  pg.querySelector('[data-sample-many]').addEventListener('click', () => {
    const counts = {};
    for (let i = 0; i < 20; i++) { const w = draw(); counts[w] = (counts[w] ?? 0) + 1; }
    msg.textContent = `20 samples: ${Object.entries(counts).sort((a, b) => b[1] - a[1]).map(([w, n]) => `${w} ×${n}`).join(', ')}`;
  });
  renderBars();

  // Embeddings
  const lines = pg.querySelector('#pg-lines');
  const neighbours = pg.querySelector('#pg-neighbours');
  const showWord = word => {
    const [, vec, [x, y]] = WORDS.find(w => w[0] === word);
    const ranked = WORDS.filter(w => w[0] !== word).map(w => ({ w, s: cosine(vec, w[1]) })).sort((a, b) => b.s - a.s).slice(0, 3);
    lines.innerHTML = ranked.map(({ w }) => `<line x1="${x}" y1="${y}" x2="${w[2][0]}" y2="${w[2][1]}"/>`).join('');
    pg.querySelectorAll('.pg-dot').forEach(d => {
      d.classList.toggle('is-active', d.dataset.word === word);
      d.classList.toggle('is-near', ranked.some(r => r.w[0] === d.dataset.word));
    });
    pg.querySelectorAll('.pg-word').forEach(b => b.setAttribute('aria-pressed', b.dataset.word === word));
    neighbours.innerHTML = ranked.map(({ w, s }) => `<li><strong>${w[0]}</strong> <span class="muted">cosine ${s.toFixed(2)}</span></li>`).join('');
  };
  pg.addEventListener('click', e => {
    const target = e.target.closest('[data-word]');
    if (target) showWord(target.dataset.word);
  });
  showWord('cat');

  return () => {};
}
