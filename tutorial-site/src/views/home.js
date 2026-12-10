import { icon } from '../icons.js';
import { store } from '../store.js';
import { esc, formatDate } from '../utils.js';
import { data, getLesson } from '../data.js';
import { categoryCard, lessonCard, pathCard } from '../components.js';
import { playgroundHtml, mountPlayground } from '../playground.js';

const FEATURED = ['what-is-ai', 'llm-basics', 'better-prompts', 'rag-foundations', 'agent-workflows', 'mcp-introduction'];

// The most recent "AI updates" briefing (briefings are ordered chronologically).
function latestBriefing() {
  return data.lessons.filter(l => l.id.startsWith('ai-updates-')).sort((a, b) => b.order - a.order)[0];
}

export function homeView() {
  const completed = store.completedIds().filter(getLesson);
  const lastPath = data.paths.find(p => p.lessons.some(id => store.isCompleted(id)) && p.lessons.some(id => !store.isCompleted(id)));
  const nextId = lastPath?.lessons.find(id => !store.isCompleted(id));
  const next = nextId && getLesson(nextId);
  const planned = data.categories.reduce((n, c) => n + (c.planned?.length ?? 0), 0);
  const briefing = latestBriefing();
  const fresh = data.lessons.filter(l => l.new && l !== briefing);

  return {
    title: 'AI Learning Hub: learn AI step by step',
    html: `
    <section class="hero">
      <div class="hero-glow" aria-hidden="true"><span></span><span></span><span></span></div>
      <div class="container hero-grid">
        <div class="hero-copy">
          ${briefing ? `<a class="hero-pill" href="#/lesson/${esc(briefing.id)}"><span class="pill-dot" aria-hidden="true"></span>New: ${esc(briefing.title.replace('AI updates: ', ''))} ${icon('arrow-right', 14)}</a>` : ''}
          <h1 tabindex="-1">Learn AI one clear lesson at a time.</h1>
          <p class="lead">Tutorials, learning paths, hands-on demos, and ${data.questions.length} practice questions for beginners, developers, engineers, QA testers, and managers.</p>
          <div class="hero-actions">
            <a class="btn btn-primary btn-lg" href="#/paths">Start Learning ${icon('arrow-right', 18)}</a>
            <a class="btn btn-secondary btn-lg" href="#/practice">${icon('layers', 18)} Practice now</a>
          </div>
          <dl class="stats">
            <div><dt>Tutorials</dt><dd>${data.lessons.length}</dd></div>
            <div><dt>Questions with answers</dt><dd>${data.questions.length}</dd></div>
            <div><dt>Topic categories</dt><dd>${data.categories.length}</dd></div>
            <div><dt>Learning paths</dt><dd>${data.paths.length}</dd></div>
          </dl>
        </div>
        ${playgroundHtml()}
      </div>
    </section>
    ${next ? `<section class="container section continue" aria-labelledby="continue-h">
      <div class="card continue-card">
        <div><p class="eyebrow">Continue ${esc(lastPath.name)}</p><h2 id="continue-h">${esc(next.title)}</h2>
        <p>${completed.length} ${completed.length === 1 ? 'lesson' : 'lessons'} completed so far.</p></div>
        <a class="btn btn-primary" href="#/lesson/${esc(next.id)}">Resume ${icon('arrow-right', 18)}</a>
      </div></section>` : ''}
    ${briefing || fresh.length ? `<section class="container section" aria-labelledby="new-h">
      <div class="section-head"><h2 id="new-h">What’s new</h2><a href="#/library">All topics ${icon('arrow-right', 16)}</a></div>
      <p class="section-lead">Fresh lessons on the topics shaping AI right now, reviewed against their sources.</p>
      <div class="whats-new">
        ${briefing ? `<article class="card briefing-card">
          <span class="briefing-icon">${icon('newspaper', 26)}</span>
          <p class="eyebrow">Monthly briefing · reviewed ${formatDate(briefing.reviewed)}</p>
          <h3><a class="stretched" href="#/lesson/${esc(briefing.id)}">${esc(briefing.title)}</a></h3>
          <p>${esc(briefing.description)}</p>
          <span class="card-cta" aria-hidden="true">Read the briefing ${icon('arrow-right', 16)}</span>
        </article>` : ''}
        <div class="grid grid-3 new-grid">${fresh.map(l => lessonCard(l)).join('')}</div>
      </div>
    </section>` : ''}
    <section class="container section" aria-labelledby="paths-h">
      <div class="section-head"><h2 id="paths-h">Learning paths</h2><a href="#/paths">All paths ${icon('arrow-right', 16)}</a></div>
      <p class="section-lead">Pick the path that matches your role. Each one orders the lessons for you.</p>
      <div class="grid grid-path">${data.paths.map(pathCard).join('')}</div>
    </section>
    <section class="container section" aria-labelledby="practice-h">
      <div class="practice-band">
        <div class="band-copy">
          <p class="eyebrow">${icon('flame', 16)} Practice mode</p>
          <h2 id="practice-h">Test yourself with flashcards and quick quizzes</h2>
          <p>Shuffle ${data.questions.length} questions by topic, role, or level. Flip cards, track your streak, and see which topics need review.</p>
        </div>
        <div class="band-actions">
          <a class="btn btn-primary btn-lg" href="#/practice">${icon('layers', 18)} Open flashcards</a>
          <a class="btn btn-secondary btn-lg" href="#/practice?mode=quiz">${icon('zap', 18)} Quick quiz</a>
        </div>
        <div class="band-cards" aria-hidden="true"><span></span><span></span><span></span></div>
      </div>
    </section>
    <section class="container section" aria-labelledby="featured-h">
      <div class="section-head"><h2 id="featured-h">Featured tutorials</h2><a href="#/library">Topic library ${icon('arrow-right', 16)}</a></div>
      <div class="grid grid-3">${FEATURED.map(getLesson).filter(Boolean).map(l => lessonCard(l)).join('')}</div>
    </section>
    <section class="container section" aria-labelledby="topics-h">
      <div class="section-head"><h2 id="topics-h">Topic categories</h2></div>
      <p class="section-lead">${data.lessons.length} published tutorials across ${data.categories.length} categories.${planned ? ` ${planned} more are marked “Coming soon”.` : ' Explore the full curriculum at your own pace.'}</p>
      <div class="grid grid-3 categories">${data.categories.map(categoryCard).join('')}</div>
    </section>
    <section class="container section" aria-labelledby="more-h">
      <h2 id="more-h" class="visually-hidden">More ways to learn</h2>
      <div class="grid grid-4">
        <a class="card feature-card" href="#/questions">${icon('circle-help', 24)}<h3>Questions & answers</h3><p>${data.questions.length} conceptual, practical, scenario-based, and interview questions.</p></a>
        <a class="card feature-card" href="#/practice">${icon('layers', 24)}<h3>Practice mode</h3><p>Flashcards and quick quizzes with instant feedback and streaks.</p></a>
        <a class="card feature-card" href="#/projects">${icon('hammer', 24)}<h3>Practice projects</h3><p>${data.projects.length} guided projects with requirements, steps, and success criteria.</p></a>
        <a class="card feature-card" href="#/my-learning">${icon('graduation-cap', 24)}<h3>My learning</h3><p>Track completed lessons, bookmarks, and quiz results. No account needed.</p></a>
      </div>
    </section>`,
    mount: root => mountPlayground(root)
  };
}

