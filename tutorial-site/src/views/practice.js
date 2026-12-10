import { icon } from '../icons.js';
import { esc, href, options, emptyState, levelBadge, plural } from '../utils.js';
import { data, getCategory, searchQuestions, LEVELS, ROLES } from '../data.js';
import { breadcrumbs } from '../components.js';

const DECK_SIZE = 20;
const QUIZ_SIZE = 10;
const BEST_KEY = 'ai-learning-hub:best-streak';

const shuffle = list => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

function readBest() {
  try { return Number.parseInt(localStorage.getItem(BEST_KEY) ?? '0', 10) || 0; } catch { return 0; }
}
function writeBest(n) {
  try { localStorage.setItem(BEST_KEY, String(n)); } catch { /* best streak is a convenience only */ }
}

const typing = el => el && (el.matches('input, select, textarea') || el.isContentEditable);

export function practiceView(params) {
  const state = {
    mode: params.get('mode') === 'quiz' ? 'quiz' : 'cards',
    category: params.get('category') ?? '', role: params.get('role') ?? '', level: params.get('level') ?? ''
  };
  if (state.category && !getCategory(state.category)) state.category = '';

  const modeLink = (mode, label, ic) => {
    const on = state.mode === mode;
    return `<a class="seg${on ? ' active' : ''}" href="${href('/practice', { ...state, mode: mode === 'cards' ? '' : mode })}"${on ? ' aria-current="page"' : ''}>${icon(ic, 16)} ${label}</a>`;
  };

  return {
    title: 'Practice mode',
    html: `<div class="container page narrow">
      ${breadcrumbs([['Home', '#/'], ['Practice']])}
      <header class="page-head practice-head">
        <div><h1 tabindex="-1">Practice mode</h1>
        <p class="lead">Learn by recalling. Flip flashcards and grade yourself, or take a quick quiz with instant feedback.</p></div>
        <nav class="segmented" aria-label="Practice mode">${modeLink('cards', 'Flashcards', 'layers')}${modeLink('quiz', 'Quick quiz', 'zap')}</nav>
      </header>
      <form class="filters practice-filters" aria-label="Choose questions">
        <div class="field"><label for="pr-cat">Topic</label><select id="pr-cat" name="category">${options(data.categories.filter(c => c.lessons.length).map(c => [c.id, c.name]), state.category, 'All topics')}</select></div>
        <div class="field"><label for="pr-role">Role</label><select id="pr-role" name="role">${options(ROLES, state.role, 'All roles')}</select></div>
        <div class="field"><label for="pr-level">Difficulty</label><select id="pr-level" name="level">${options(LEVELS, state.level, 'All levels')}</select></div>
        <div class="field field-btn"><button type="button" class="btn btn-secondary" data-shuffle>${icon('shuffle', 16)} New deck</button></div>
      </form>
      <div id="practice-root"></div>
    </div>`,
    mount(root) {
      const form = root.querySelector('.filters');
      const out = root.querySelector('#practice-root');
      let deck = [];
      let i = 0;
      let flipped = false;
      let marks = {};
      let quiz = null;

      const pool = () => searchQuestions('', state);
      const newDeck = (from = null) => {
        const source = from ?? pool();
        deck = shuffle(source).slice(0, state.mode === 'quiz' ? QUIZ_SIZE : DECK_SIZE);
        i = 0; flipped = false; marks = {};
        quiz = state.mode === 'quiz' ? { answered: null, score: 0, streak: 0, bestRun: 0, missed: [] } : null;
        render(source.length);
      };

      const meta = q => `<span class="chips"><span class="chip">${esc(q.type)}</span>${levelBadge(q.level)}<span class="chip chip-quiet">${esc(getCategory(q.category).name)}</span>${q.extra ? '<span class="chip chip-new">Practice bank</span>' : ''}</span>`;

      const progress = (n, total, label) => `<div class="progress" role="progressbar" aria-label="${esc(label)}" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${n}"><span style="width:${total ? (n / total) * 100 : 0}%"></span></div>`;

      function cardsHtml(total) {
        if (i >= deck.length) {
          const known = Object.values(marks).filter(m => m === 'known').length;
          const again = deck.filter(q => marks[q.id] === 'again');
          return `<div class="practice-done card" tabindex="-1">
            <span class="done-icon">${icon('trophy', 32)}</span>
            <h2>Deck complete</h2>
            <p>You knew <strong>${known}</strong> of ${deck.length} cards${again.length ? ` and marked ${plural(again.length, 'card')} to review` : ''}.</p>
            <div class="hero-actions">${again.length ? `<button type="button" class="btn btn-primary" data-review>${icon('rotate-ccw', 16)} Review ${plural(again.length, 'card')}</button>` : ''}
              <button type="button" class="btn btn-secondary" data-shuffle>${icon('shuffle', 16)} Shuffle a new deck</button></div>
          </div>`;
        }
        const q = deck[i];
        const known = Object.values(marks).filter(m => m === 'known').length;
        const again = Object.values(marks).filter(m => m === 'again').length;
        return `<p class="result-count" role="status">Card ${i + 1} of ${deck.length} · drawn from ${plural(total, 'matching question')}</p>
          ${progress(i, deck.length, 'Deck progress')}
          <div class="tally"><span class="tally-known">${icon('circle-check', 15)} ${known} known</span><span class="tally-again">${icon('rotate-ccw', 15)} ${again} to review</span></div>
          <div class="flashcard${flipped ? ' is-flipped' : ''}" data-flip>
            <div class="fc-inner">
              <div class="fc-face fc-front" ${flipped ? 'aria-hidden="true"' : ''}>${meta(q)}<p class="fc-q">${esc(q.question)}</p><span class="fc-hint">${icon('eye', 15)} Click the card or press Space to reveal</span></div>
              <div class="fc-face fc-back" ${flipped ? '' : 'aria-hidden="true"'}><p class="fc-label">Answer</p><p class="fc-a">${esc(q.answer)}</p>
                <a href="#/lesson/${esc(q.lesson.id)}" ${flipped ? '' : 'tabindex="-1"'}>${icon('book-open', 15)} ${esc(q.lesson.title)}</a></div>
            </div>
          </div>
          <div class="fc-controls">
            <button type="button" class="btn btn-ghost" data-prev ${i === 0 ? 'disabled' : ''} aria-label="Previous card">${icon('chevron-left', 18)}</button>
            ${flipped
              ? `<button type="button" class="btn btn-again" data-mark="again">${icon('rotate-ccw', 16)} Review again</button><button type="button" class="btn btn-known" data-mark="known">${icon('check', 16)} Got it</button>`
              : `<button type="button" class="btn btn-primary btn-wide" data-reveal>${icon('eye', 16)} Show answer</button>`}
            <button type="button" class="btn btn-ghost" data-next aria-label="Skip to next card">${icon('chevron-right', 18)}</button>
          </div>
          <p class="kbd-hint">${icon('keyboard', 15)} <kbd>Space</kbd> flip · <kbd>←</kbd> <kbd>→</kbd> move · <kbd>1</kbd> review again · <kbd>2</kbd> got it</p>
          <div class="visually-hidden" aria-live="polite">${flipped ? `Answer: ${esc(q.answer)}` : ''}</div>`;
      }

      function quizHtml(total) {
        if (i >= deck.length) {
          const best = readBest();
          const pct = Math.round((quiz.score / deck.length) * 100);
          return `<div class="practice-done card" tabindex="-1">
            <div class="score-ring" style="--pct:${pct}"><span>${quiz.score}/${deck.length}</span></div>
            <h2>${pct >= 80 ? 'Great work!' : pct >= 50 ? 'Good progress' : 'Keep practising'}</h2>
            <p>Longest streak this round: <strong>${quiz.bestRun}</strong> · your best: <strong>${best}</strong></p>
            ${quiz.missed.length ? `<div class="missed"><h3>Review these lessons</h3><ul>${[...new Map(quiz.missed.map(q => [q.lesson.id, q.lesson])).values()].map(l => `<li><a href="#/lesson/${esc(l.id)}">${esc(l.title)}</a></li>`).join('')}</ul></div>` : ''}
            <div class="hero-actions"><button type="button" class="btn btn-primary" data-shuffle>${icon('zap', 16)} New quiz</button></div>
          </div>`;
        }
        const q = deck[i];
        const a = quiz.answered;
        return `<p class="result-count" role="status">Question ${i + 1} of ${deck.length} · drawn from ${plural(total, 'matching question')}</p>
          ${progress(i + (a === null ? 0 : 1), deck.length, 'Quiz progress')}
          <div class="tally"><span class="tally-known">${icon('target', 15)} Score ${quiz.score}</span><span class="tally-streak${quiz.streak >= 3 ? ' hot' : ''}">${icon('flame', 15)} Streak ${quiz.streak}</span><span class="muted">Best ${readBest()}</span></div>
          <div class="quiz-card card">
            ${meta(q)}
            <h2 class="quiz-card-q">${esc(q.question)}</h2>
            <div class="options">${q.options.map((o, j) => {
              const cls = a === null ? '' : j === q.correct ? ' is-answer' : j === a ? ' is-picked-wrong' : '';
              return `<button type="button" class="option option-btn${cls}" data-option="${j}" ${a === null ? '' : 'disabled'}><span class="opt-key">${'AB'[j]}</span><span>${esc(o)}</span></button>`;
            }).join('')}</div>
            ${a === null ? '' : `<div class="quiz-feedback ${a === q.correct ? 'ok' : 'bad'}" role="status" tabindex="-1">
              <strong>${a === q.correct ? `${icon('circle-check', 16)} Correct!` : `${icon('x', 16)} Not quite.`}</strong> ${esc(q.answer)}
              <a href="#/lesson/${esc(q.lesson.id)}">${icon('book-open', 15)} ${esc(q.lesson.title)}</a></div>
              <div class="quiz-next"><button type="button" class="btn btn-primary" data-next>${i + 1 === deck.length ? 'See results' : 'Next question'} ${icon('arrow-right', 16)}</button></div>`}
          </div>
          <p class="kbd-hint">${icon('keyboard', 15)} <kbd>A</kbd> <kbd>B</kbd> answer · <kbd>Enter</kbd> next</p>`;
      }

      function render(total = pool().length, focusSel = null) {
        if (!deck.length) {
          out.innerHTML = emptyState('No questions match these filters', 'Choose a different topic, role, or difficulty.');
          return;
        }
        out.innerHTML = state.mode === 'quiz' ? quizHtml(total) : cardsHtml(total);
        const el = focusSel && out.querySelector(focusSel);
        el?.focus({ preventScroll: true });
      }

      const sync = () => {
        history.replaceState(null, '', href('/practice', { ...state, mode: state.mode === 'cards' ? '' : state.mode }));
        root.querySelectorAll('.segmented a').forEach(a => {
          const m = a.textContent.includes('Quick') ? 'quiz' : '';
          a.setAttribute('href', href('/practice', { ...state, mode: m }));
        });
        newDeck();
      };

      const flip = () => { if (state.mode === 'cards' && i < deck.length) { flipped = !flipped; render(undefined, flipped ? '[data-mark="known"]' : '[data-reveal]'); } };
      const move = step => {
        if (state.mode !== 'cards') return;
        i = Math.max(0, Math.min(deck.length, i + step));
        flipped = false;
        render(undefined, i >= deck.length ? '.practice-done' : '[data-reveal]');
      };
      const mark = m => {
        if (state.mode !== 'cards' || !flipped || i >= deck.length) return;
        marks[deck[i].id] = m;
        move(1);
      };
      const answer = j => {
        if (state.mode !== 'quiz' || i >= deck.length || quiz.answered !== null) return;
        const q = deck[i];
        quiz.answered = j;
        if (j === q.correct) {
          quiz.score++; quiz.streak++;
          quiz.bestRun = Math.max(quiz.bestRun, quiz.streak);
          if (quiz.streak > readBest()) writeBest(quiz.streak);
        } else {
          quiz.streak = 0;
          quiz.missed.push(q);
        }
        render(undefined, '[data-next]');
      };
      const nextQuestion = () => {
        if (state.mode !== 'quiz' || quiz.answered === null) return;
        i++;
        quiz.answered = null;
        render(undefined, i >= deck.length ? '.practice-done' : '[data-option="0"]');
      };

      form.addEventListener('submit', e => e.preventDefault());
      for (const name of ['category', 'role', 'level']) {
        form[name].addEventListener('change', () => { state[name] = form[name].value; sync(); });
      }
      root.addEventListener('click', e => {
        if (e.target.closest('[data-shuffle]')) return newDeck();
        if (e.target.closest('[data-review]')) {
          const again = deck.filter(q => marks[q.id] === 'again');
          deck = shuffle(again); i = 0; flipped = false; marks = {};
          return render(undefined, '[data-reveal]');
        }
        if (e.target.closest('[data-reveal]')) return flip();
        if (e.target.closest('[data-prev]')) return move(-1);
        if (e.target.closest('[data-next]')) return state.mode === 'quiz' ? nextQuestion() : move(1);
        const m = e.target.closest('[data-mark]');
        if (m) return mark(m.dataset.mark);
        const opt = e.target.closest('[data-option]');
        if (opt) return answer(Number(opt.dataset.option));
        if (e.target.closest('[data-flip]') && !e.target.closest('a')) return flip();
      });
      const onKey = e => {
        if (typing(document.activeElement) || e.ctrlKey || e.metaKey || e.altKey) return;
        if (state.mode === 'cards') {
          if (e.key === ' ' && !document.activeElement?.matches('button, a')) { e.preventDefault(); flip(); }
          else if (e.key === 'ArrowRight') move(1);
          else if (e.key === 'ArrowLeft') move(-1);
          else if (e.key === '1') mark('again');
          else if (e.key === '2') mark('known');
        } else {
          const k = e.key.toLowerCase();
          if (k === 'a' || k === 'b') answer(k === 'a' ? 0 : 1);
          else if (e.key === 'Enter' && quiz?.answered !== null && !document.activeElement?.matches('button, a')) nextQuestion();
        }
      };
      document.addEventListener('keydown', onKey);
      newDeck();
      return () => document.removeEventListener('keydown', onKey);
    }
  };
}
