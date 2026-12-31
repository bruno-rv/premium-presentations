import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';

import { loadScript, makeWindow, SHARED } from './_helpers.mjs';

const THEME_CSS = readFileSync(join(SHARED, 'premium-themes.css'), 'utf8');

const AMA_SLIDES = `
  <section class="slide ama-question" id="slide-1">
    <h1>Question</h1>
    <p class="ama-answer">The answer is staged.</p>
  </section>
  <section class="slide ama-question" id="slide-2">
    <h2>Second</h2>
    <p class="ama-answer">Direct navigation shows this immediately.</p>
  </section>
  <section class="slide" id="slide-3"><h2>Third</h2></section>
`;

function setup(theme = 'ama') {
  const dom = makeWindow({
    url: 'http://localhost/ama.html',
    slides: AMA_SLIDES,
  });
  const { document } = dom.window;
  document.documentElement.dataset.theme = theme;
  const style = document.createElement('style');
  style.textContent = THEME_CSS;
  document.head.appendChild(style);

  loadScript(dom, 'premium-controls.js');
  document.dispatchEvent(new dom.window.Event('DOMContentLoaded'));
  loadScript(dom, 'slide-engine.js');
  const engine = new dom.window.SlideEngine();
  return { dom, document, engine, api: dom.window.PremiumPresentations };
}

function press(window, code, key = code) {
  window.document.dispatchEvent(new window.KeyboardEvent('keydown', {
    code,
    key,
    bubbles: true,
    cancelable: true,
  }));
}

function clickAt(window, engine, target, clientX) {
  // The runtime deliberately ignores clicks for 450ms after a touch swipe.
  // Set the hook just past that boundary so this unit test exercises a real
  // click without relying on wall-clock timing.
  engine._lastTouchNavigation = window.performance.now() - 451;
  target.dispatchEvent(new window.MouseEvent('click', {
    bubbles: true,
    cancelable: true,
    clientX,
  }));
}

function answerVisible(document, slideSelector = '#slide-1') {
  const slide = document.querySelector(slideSelector);
  assert.ok(slide, `expected ${slideSelector} in fixture`);
  return slide.classList.contains('ama-answer-visible');
}

test('AMA next/prev stages use keyboard and click without changing slides', (t) => {
  const { dom, document, engine } = setup();
  t.after(() => dom.window.close());

  assert.equal(engine.current, 0);
  assert.equal(answerVisible(document), false);

  press(dom.window, 'ArrowRight');
  assert.equal(engine.current, 0, 'next reveals before advancing the slide');
  assert.equal(answerVisible(document), true);

  press(dom.window, 'ArrowLeft');
  assert.equal(engine.current, 0, 'backward keyboard navigation hides the answer first');
  assert.equal(answerVisible(document), false);

  clickAt(dom.window, engine, document.getElementById('deck'), 900);
  assert.equal(engine.current, 0, 'right-side click reveals the answer');
  assert.equal(answerVisible(document), true);

  clickAt(dom.window, engine, document.getElementById('deck'), 0);
  assert.equal(answerVisible(document), false, 'left-side click hides the answer');

  press(dom.window, 'ArrowRight');
  press(dom.window, 'ArrowRight');
  assert.equal(engine.current, 1, 'next advances once the answer is already visible');
  assert.equal(answerVisible(document, '#slide-2'), false, 'next enters the next question collapsed');

  press(dom.window, 'ArrowLeft');
  assert.equal(engine.current, 0, 'backward navigation returns to the previous slide');
  assert.equal(answerVisible(document), true, 'direct backward entry shows the previous answer');
});

test('AMA direct click navigation bypasses staged beats', (t) => {
  const { dom, document, engine } = setup();
  t.after(() => dom.window.close());

  const thirdDot = document.querySelector('#dots .deck-dot-item:nth-child(2) .deck-dot');
  assert.ok(thirdDot, 'slide timeline should expose a clickable second slide');
  thirdDot.click();

  assert.equal(engine.current, 1);
  assert.equal(answerVisible(document, '#slide-2'), true);
});

test('AMA print keeps every slide visible and preserves navigation state', async (t) => {
  const { dom, document, engine, api } = setup();
  t.after(() => dom.window.close());

  let printCalls = 0;
  dom.window.print = () => { printCalls += 1; };
  await api.exportPdf();
  assert.equal(printCalls, 1);
  assert.equal(document.body.classList.contains('print-pdf'), true);
  assert.equal(document.querySelectorAll('#deck .slide.visible').length, 3);

  dom.window.dispatchEvent(new dom.window.Event('afterprint'));
  assert.equal(document.body.classList.contains('print-pdf'), false);
  assert.equal(engine.current, 0, 'print does not change the active slide');
});

test('AMA native theme switches via keyboard and select', (t) => {
  const { dom, document, engine, api } = setup('clawd');
  t.after(() => dom.window.close());

  const themes = api.getThemes();
  assert.ok(themes.length >= 6, `expected at least six native themes, got ${themes.length}`);
  assert.ok(themes.includes('ama'), 'AMA must be discovered from the native theme CSS');

  const select = document.getElementById('premium-theme');
  assert.ok(select, 'theme select should be mounted');
  assert.ok([...select.options].some((option) => option.value === 'ama'));

  const amaIndex = themes.indexOf('ama');
  const previousTheme = themes[(amaIndex - 1 + themes.length) % themes.length];
  api.setTheme(previousTheme);
  press(dom.window, 'KeyT', 't');
  assert.equal(document.documentElement.dataset.theme, 'ama');
  assert.equal(document.documentElement.dataset.slideMotionReady, 'true');

  select.value = 'warm';
  select.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
  assert.equal(document.documentElement.dataset.theme, 'warm');
  assert.equal(document.documentElement.dataset.slideMotionReady, undefined);
  assert.equal(document.querySelector('#slide-1').classList.contains('ama-answer-visible'), false);
  clickAt(dom.window, engine, document.getElementById('deck'), 900);
  assert.equal(engine.current, 0, 'non-AMA themes keep click navigation passive');

  select.value = 'ama';
  select.dispatchEvent(new dom.window.Event('change', { bubbles: true }));
  assert.equal(document.documentElement.dataset.theme, 'ama');
  assert.equal(document.documentElement.dataset.slideMotionReady, 'true');
});
