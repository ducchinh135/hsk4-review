// Unit tests for URL -> page matching. Run: npm run test:unit
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { QUIZ_TYPES } from '../src/quiz.js';
import { COMPARE_PAGES, GRAMMAR_PAGES, PAGES, PAGE_TITLES, SECTIONS, SECTION_GROUPS, bottomTabOf, isResumable, matchRoute, sectionOf, showsBottomNav } from '../src/routes.js';

const page = (p) => ({ page: p, params: {}, path: '/vocab/' + p });

test('matchRoute() maps the vocabulary pages', () => {
  assert.deepEqual(matchRoute('/vocab/words'), page('words'));
  assert.deepEqual(matchRoute('/vocab/review'), page('review'));
  assert.deepEqual(matchRoute('/vocab/practice'), page('practice'));
});

const gpage = (p, path) => ({ page: p, params: {}, path });

test('matchRoute() maps the grammar pages', () => {
  assert.deepEqual(matchRoute('/grammar'), gpage('grammar', '/grammar'));
  assert.deepEqual(matchRoute('/grammar/'), gpage('grammar', '/grammar'));
  assert.deepEqual(matchRoute('/grammar/practice'), gpage('grammar-practice', '/grammar/practice'));
  assert.deepEqual(matchRoute('/grammar/review'), gpage('grammar-review', '/grammar/review'));
  assert.deepEqual(matchRoute('//grammar//practice/'), gpage('grammar-practice', '/grammar/practice'));
});

test('matchRoute() sends unknown grammar paths to /grammar', () => {
  for (const p of ['/grammar/x', '/grammar/xyz', '/grammar/practice/1', '/grammar/Practice', '/grammar/review/x']) {
    assert.deepEqual(matchRoute(p), gpage('grammar', '/grammar'), p);
  }
});

test('GRAMMAR_PAGES lists the grammar tabs, and every page has a title', () => {
  assert.deepEqual(GRAMMAR_PAGES.map((p) => p.path), ['/grammar', '/grammar/practice']);
  for (const p of GRAMMAR_PAGES) assert.equal(matchRoute(p.path).page, p.page);
  for (const p of ['words', 'review', 'practice', 'exercise', 'grammar', 'grammar-practice', 'grammar-review']) assert.ok(PAGE_TITLES[p], p);
});

test('matchRoute() maps the compare pages', () => {
  assert.deepEqual(matchRoute('/compare'), gpage('compare', '/compare'));
  assert.deepEqual(matchRoute('/compare/'), gpage('compare', '/compare'));
  assert.deepEqual(matchRoute('/compare/practice'), gpage('compare-practice', '/compare/practice'));
  assert.deepEqual(matchRoute('/compare/review'), gpage('compare-review', '/compare/review'));
  assert.deepEqual(matchRoute('//compare//review/'), gpage('compare-review', '/compare/review'));
});

test('matchRoute() sends unknown compare paths to /compare', () => {
  for (const p of ['/compare/x', '/compare/practice/1', '/compare/Practice', '/compare/review/x', '/compare/grammar']) {
    assert.deepEqual(matchRoute(p), gpage('compare', '/compare'), p);
  }
});

test('COMPARE_PAGES lists the compare tabs, and every page has a title', () => {
  assert.deepEqual(COMPARE_PAGES.map((p) => p.path), ['/compare', '/compare/practice']);
  for (const p of COMPARE_PAGES) assert.equal(matchRoute(p.path).page, p.page);
  for (const p of ['compare', 'compare-practice', 'compare-review']) assert.ok(PAGE_TITLES[p], p);
});

test('matchRoute() redirects the old pre-sidebar URLs into /vocab', () => {
  assert.deepEqual(matchRoute('/words'), page('words'));
  assert.deepEqual(matchRoute('/review'), page('review'));
  assert.deepEqual(matchRoute('/practice'), page('practice'));
  assert.deepEqual(matchRoute('/practice/pinyin'), { page: 'exercise', params: { type: 'pinyin' }, path: '/vocab/practice/pinyin' });
});

test('matchRoute() sends unknown paths to /vocab/review', () => {
  for (const p of ['/nope', '/index.html', '/Words', '/words/foo', '/daily', '/api/me', '/vocab/L0', '/vocab/L21', '/vocab/l3', '/vocab/L3/x', '/L3']) {
    assert.deepEqual(matchRoute(p), page('review'), p);
  }
});

test('matchRoute() maps the lesson list and one lesson', () => {
  assert.deepEqual(matchRoute('/vocab'), { page: 'vocab-lessons', params: {}, path: '/vocab' });
  assert.deepEqual(matchRoute('/vocab/'), { page: 'vocab-lessons', params: {}, path: '/vocab' });
  assert.deepEqual(matchRoute('/vocab/L1'), { page: 'vocab-lesson', params: { lesson: 'L1' }, path: '/vocab/L1' });
  assert.deepEqual(matchRoute('//vocab/L20/'), { page: 'vocab-lesson', params: { lesson: 'L20' }, path: '/vocab/L20' });
  for (const p of ['vocab-lessons', 'vocab-lesson']) {
    assert.equal(sectionOf(p), 'vocab');
    assert.ok(PAGE_TITLES[p], p);
  }
});

test('matchRoute() ignores trailing and doubled slashes', () => {
  assert.deepEqual(matchRoute('/vocab/words/'), page('words'));
  assert.deepEqual(matchRoute('//vocab//words'), page('words'));
  assert.deepEqual(matchRoute('/vocab/practice/'), page('practice'));
});

test('matchRoute() resolves every exercise type', () => {
  for (const [type] of QUIZ_TYPES) {
    assert.deepEqual(matchRoute('/vocab/practice/' + type), { page: 'exercise', params: { type }, path: '/vocab/practice/' + type });
  }
});

test('matchRoute() sends an unknown or over-long practice path to /vocab/practice', () => {
  assert.deepEqual(matchRoute('/vocab/practice/xyz'), page('practice'));
  assert.deepEqual(matchRoute('/vocab/practice/pinyin/extra'), page('practice'));
  assert.deepEqual(matchRoute('/vocab/practice/Pinyin'), page('practice'));
});

test('PAGES and SECTIONS list the navigation entries in order', () => {
  assert.deepEqual(PAGES.map((p) => p.path), ['/vocab', '/vocab/words', '/vocab/review', '/vocab/practice']);
  assert.deepEqual(SECTIONS.map((s) => s.id), ['dashboard', 'vocab', 'grammar', 'compare', 'listening', 'reading', 'speaking', 'exam', 'mistakes', 'games', 'tree', 'badges', 'settings']);
  for (const s of SECTIONS) assert.equal(matchRoute(s.path).path, s.path);
});

test('sectionOf() groups pages by section', () => {
  for (const p of ['grammar', 'grammar-practice', 'grammar-review']) assert.equal(sectionOf(p), 'grammar');
  for (const p of ['compare', 'compare-practice', 'compare-review']) assert.equal(sectionOf(p), 'compare');
  for (const p of ['words', 'review', 'practice', 'exercise']) assert.equal(sectionOf(p), 'vocab');
  for (const p of ['listening-hub', 'listening-tips', 'listening-practice', 'listening-review']) assert.equal(sectionOf(p), 'listening');
});

const lpage = (page, params, path) => ({ page, params, path });
const HUB = lpage('listening-hub', { part: 'p1' }, '/listening/p1');

test('matchRoute() maps the listening pages', () => {
  assert.deepEqual(matchRoute('/listening'), HUB);
  assert.deepEqual(matchRoute('/listening/'), HUB);
  assert.deepEqual(matchRoute('/listening/p1'), HUB);
  assert.deepEqual(matchRoute('/listening/p1/tips'), lpage('listening-tips', { part: 'p1' }, '/listening/p1/tips'));
  assert.deepEqual(matchRoute('/listening/p1/review'), lpage('listening-review', { part: 'p1' }, '/listening/p1/review'));
  for (const type of ['detail', 'attitude', 'infer', 'mix']) {
    assert.deepEqual(matchRoute('/listening/p1/practice/' + type), lpage('listening-practice', { part: 'p1', type }, '/listening/p1/practice/' + type));
  }
  assert.deepEqual(matchRoute('//listening//p1//tips/'), lpage('listening-tips', { part: 'p1' }, '/listening/p1/tips'));
});

test('matchRoute() sends unknown listening paths to the Part 1 hub', () => {
  for (const p of ['/listening/p4', '/listening/p3/practice/xyz', '/listening/p2/practice/xyz', '/listening/p1/practice/xyz', '/listening/p1/practice', '/listening/p1/tips/x', '/listening/P1', '/listening/p1/review/1', '/listening/x/y/z']) {
    assert.deepEqual(matchRoute(p), HUB, p);
  }
});

test('every listening page has a title', () => {
  for (const p of ['listening-hub', 'listening-tips', 'listening-practice', 'listening-review']) assert.ok(PAGE_TITLES[p], p);
});

test('matchRoute() maps the Part 2 listening pages', () => {
  assert.deepEqual(matchRoute('/listening/p2'), lpage('listening-hub', { part: 'p2' }, '/listening/p2'));
  assert.deepEqual(matchRoute('/listening/p2/tips'), lpage('listening-tips', { part: 'p2' }, '/listening/p2/tips'));
  assert.deepEqual(matchRoute('/listening/p2/review'), lpage('listening-review', { part: 'p2' }, '/listening/p2/review'));
  for (const type of ['detail', 'reason', 'attitude', 'infer', 'mix']) {
    assert.deepEqual(matchRoute('/listening/p2/practice/' + type), lpage('listening-practice', { part: 'p2', type }, '/listening/p2/practice/' + type));
  }
  // Part 1 types are not Part 2 types
  assert.deepEqual(matchRoute('/listening/p2/practice/xyz'), HUB);
});

const RHUB = lpage('reading-hub', { part: 'p1' }, '/reading/p1');

test('sectionOf() puts the reading pages in the reading section', () => {
  for (const p of ['reading-hub', 'reading-tips', 'reading-practice', 'reading-review']) assert.equal(sectionOf(p), 'reading');
});

test('matchRoute() maps the reading pages', () => {
  assert.deepEqual(matchRoute('/reading'), RHUB);
  assert.deepEqual(matchRoute('/reading/'), RHUB);
  assert.deepEqual(matchRoute('/reading/p1'), RHUB);
  assert.deepEqual(matchRoute('/reading/p1/tips'), lpage('reading-tips', { part: 'p1' }, '/reading/p1/tips'));
  assert.deepEqual(matchRoute('/reading/p1/review'), lpage('reading-review', { part: 'p1' }, '/reading/p1/review'));
  for (const type of ['sentence', 'dialogue', 'mix']) {
    assert.deepEqual(matchRoute('/reading/p1/practice/' + type), lpage('reading-practice', { part: 'p1', type }, '/reading/p1/practice/' + type));
  }
  assert.deepEqual(matchRoute('//reading//p1//tips/'), lpage('reading-tips', { part: 'p1' }, '/reading/p1/tips'));
});

test('matchRoute() sends unknown reading paths to the Part 1 hub', () => {
  for (const p of ['/reading/p4', '/reading/p2/practice/sentence', '/reading/p3/practice/pair', '/reading/p1/practice/xyz', '/reading/p1/practice', '/reading/p1/tips/x', '/reading/P1', '/reading/p1/review/1', '/reading/x/y/z']) {
    assert.deepEqual(matchRoute(p), RHUB, p);
  }
});

test('every reading page has a title', () => {
  for (const p of ['reading-hub', 'reading-tips', 'reading-practice', 'reading-review']) assert.ok(PAGE_TITLES[p], p);
});

test('matchRoute() maps the reading Part 2 pages', () => {
  assert.deepEqual(matchRoute('/reading/p2'), lpage('reading-hub', { part: 'p2' }, '/reading/p2'));
  assert.deepEqual(matchRoute('/reading/p2/tips'), lpage('reading-tips', { part: 'p2' }, '/reading/p2/tips'));
  assert.deepEqual(matchRoute('/reading/p2/review'), lpage('reading-review', { part: 'p2' }, '/reading/p2/review'));
  for (const type of ['pair', 'ref', 'time', 'topic', 'mix']) {
    assert.deepEqual(matchRoute('/reading/p2/practice/' + type), lpage('reading-practice', { part: 'p2', type }, '/reading/p2/practice/' + type));
  }
});

test('matchRoute() maps the reading Part 3 pages', () => {
  assert.deepEqual(matchRoute('/reading/p3'), lpage('reading-hub', { part: 'p3' }, '/reading/p3'));
  assert.deepEqual(matchRoute('/reading/p3/tips'), lpage('reading-tips', { part: 'p3' }, '/reading/p3/tips'));
  assert.deepEqual(matchRoute('/reading/p3/review'), lpage('reading-review', { part: 'p3' }, '/reading/p3/review'));
  for (const type of ['detail', 'gist', 'infer', 'word', 'long', 'mix']) {
    assert.deepEqual(matchRoute('/reading/p3/practice/' + type), lpage('reading-practice', { part: 'p3', type }, '/reading/p3/practice/' + type));
  }
});

test('matchRoute() maps the games pages and sends unknown ones to /games', () => {
  assert.deepEqual(matchRoute('/games'), { page: 'games', params: {}, path: '/games' });
  assert.deepEqual(matchRoute('/games/type/meaning'), { page: 'game-type', params: { mode: 'meaning' }, path: '/games/type/meaning' });
  assert.deepEqual(matchRoute('/games/type/pinyin/'), { page: 'game-type', params: { mode: 'pinyin' }, path: '/games/type/pinyin' });
  assert.deepEqual(matchRoute('/games/meteor'), { page: 'game-meteor', params: {}, path: '/games/meteor' });
  for (const p of ['/games/x', '/games/type', '/games/type/x', '/games/meteor/1']) {
    assert.deepEqual(matchRoute(p), { page: 'games', params: {}, path: '/games' }, p);
  }
  for (const p of ['games', 'game-type', 'game-meteor']) {
    assert.equal(sectionOf(p), 'games');
    assert.ok(PAGE_TITLES[p], p);
  }
});

test('matchRoute(): HSK 2.0 is gone, every /exam address lands on the 3.0 list', () => {
  const list = { page: 'exam3', params: {}, path: '/exam3' };
  for (const p of ['/exam', '/exam/3/study', '/exam/10/real', '/exam/history', '/exam/review/x', '/exam/3/x']) assert.deepEqual(matchRoute(p), list, p);
  assert.equal(sectionOf('exam3'), 'exam');
});

test('/ and /dashboard open the dashboard', () => {
  const d = { page: 'dashboard', params: {}, path: '/dashboard' };
  assert.deepEqual(matchRoute('/'), d);
  assert.deepEqual(matchRoute('/dashboard'), d);
  assert.deepEqual(matchRoute('/dashboard/x'), d);
  assert.equal(PAGE_TITLES.dashboard, 'Tổng quan');
  assert.equal(sectionOf('dashboard'), 'dashboard');
});

test('the old root-level vocabulary URLs still work', () => {
  assert.equal(matchRoute('/words').path, '/vocab/words');
  assert.equal(matchRoute('/review').path, '/vocab/review');
  assert.equal(matchRoute('/practice').path, '/vocab/practice');
});

test('sections carry their sidebar group', () => {
  assert.deepEqual(SECTIONS.map((s) => [s.id, s.group]), [
    ['dashboard', null], ['vocab', 'Học'], ['grammar', 'Học'], ['compare', 'Học'],
    ['listening', 'Kỹ năng'], ['reading', 'Kỹ năng'], ['speaking', 'Kỹ năng'], ['exam', 'Thi'], ['mistakes', 'Thi'], ['games', 'Khác'],
    ['tree', 'Tôi'], ['badges', 'Tôi'], ['settings', 'Tôi'],
  ]);
  for (const s of SECTIONS) assert.ok(s.group === null || SECTION_GROUPS.includes(s.group));
});

test('bottom bar: active tab and where it is hidden', () => {
  assert.equal(bottomTabOf('dashboard'), 'dashboard');
  for (const p of ['exam3', 'exam3-test', 'exam3-run']) assert.equal(bottomTabOf(p), 'exam');
  for (const p of ['words', 'grammar', 'listening-hub', 'games', 'game-type']) assert.equal(bottomTabOf(p), 'learn');
  assert.equal(showsBottomNav('game-meteor'), false);
  assert.equal(showsBottomNav('exam3-run'), false);
  assert.equal(showsBottomNav('exam3-test'), true);
  assert.equal(isResumable('dashboard'), false);
  assert.equal(isResumable('grammar'), true);
});

import { showsShell } from '../src/routes.js';

test('showsShell() hides the sidebar and top bar only in the exam room', () => {
  assert.equal(showsShell('exam3-run'), false);
  for (const p of ['exam3', 'exam3-test', 'review', 'dashboard', 'game-meteor']) assert.equal(showsShell(p), true, p);
});

test('the motivation pages: /tree, /badges and /settings, in the "Tôi" sidebar group', () => {
  for (const p of ['tree', 'badges', 'settings']) {
    assert.deepEqual(matchRoute('/' + p), { page: p, params: {}, path: '/' + p });
    assert.equal(sectionOf(p), p);
    assert.ok(PAGE_TITLES[p]);
    assert.equal(SECTIONS.find((s) => s.id === p).group, 'Tôi');
  }
  assert.ok(SECTION_GROUPS.includes('Tôi'));
  assert.deepEqual(matchRoute('/tree/x'), { page: 'tree', params: {}, path: '/tree' });
  for (const p of ['tree', 'badges', 'settings']) assert.equal(isResumable(p), false, 'not offered as "Tiếp tục"');
  assert.equal(bottomTabOf('tree'), 'me');
});

test('the mistakes notebook: /mistakes and its vocabulary run, a bottom-bar tab, a sidebar entry', () => {
  assert.deepEqual(matchRoute('/mistakes'), { page: 'mistakes', params: {}, path: '/mistakes' });
  assert.deepEqual(matchRoute('/mistakes/vocab'), { page: 'mistakes-vocab', params: {}, path: '/mistakes/vocab' });
  assert.deepEqual(matchRoute('/mistakes/zzz'), { page: 'mistakes', params: {}, path: '/mistakes' });
  assert.equal(sectionOf('mistakes-vocab'), 'mistakes');
  assert.equal(SECTIONS.find((s) => s.id === 'mistakes').group, 'Thi');
  assert.equal(bottomTabOf('mistakes'), 'mistakes');
  assert.ok(PAGE_TITLES.mistakes && PAGE_TITLES['mistakes-vocab']);
});

test('matchRoute() maps /search and /word/<hanzi>', () => {
  assert.deepEqual(matchRoute('/search'), { page: 'search', params: {}, path: '/search' });
  assert.deepEqual(matchRoute('/search/'), { page: 'search', params: {}, path: '/search' });
  assert.deepEqual(matchRoute('/search/x'), { page: 'search', params: {}, path: '/search' });
  assert.deepEqual(matchRoute('/word/' + encodeURIComponent('经验')), { page: 'word', params: { hanzi: '经验' }, path: '/word/' + encodeURIComponent('经验') });
  assert.deepEqual(matchRoute('/word/%E7%BB%8F%E9%AA%8C/extra'), { page: 'search', params: {}, path: '/search' });
  assert.deepEqual(matchRoute('/word'), { page: 'search', params: {}, path: '/search' });
  assert.deepEqual(matchRoute('/word/%E0%A4%A'), { page: 'search', params: {}, path: '/search' });
});

test('search and word are their own section, titled, and not offered as "Tiếp tục"', () => {
  for (const p of ['search', 'word']) {
    assert.equal(sectionOf(p), 'search');
    assert.ok(PAGE_TITLES[p]);
    assert.equal(isResumable(p), false);
    assert.equal(bottomTabOf(p), 'learn');
  }
});
