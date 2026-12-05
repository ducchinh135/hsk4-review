import assert from 'node:assert/strict';
import { test } from 'node:test';

const { orderTiles, orderEnd, shuffledOrder, gradeOrder, MAX_TILES } = await import('../src/order.js');

const seeded = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);

test('orderTiles(): words of the sentence, particles kept with the word before, no final 。', () => {
  const t = orderTiles('他给我的印象很好。');
  assert.equal(t.join(''), '他给我的印象很好');
  assert.ok(t.includes('我的'), t.join('|'));
  assert.equal(orderEnd('他给我的印象很好。'), '。');
  assert.equal(orderEnd('好'), '');
});

test('orderTiles(): at most MAX_TILES, inner commas stay on their word; too short or too long gives null', () => {
  const t = orderTiles('两个人在一起生活，只有新鲜感是不够的。');
  assert.ok(t.length <= MAX_TILES);
  assert.equal(t.join(''), '两个人在一起生活，只有新鲜感是不够的');
  assert.ok(t.every((x) => !x.startsWith('，')));
  assert.equal(orderTiles('你好。'), null);
  assert.equal(orderTiles('这'.repeat(41)), null);
  assert.equal(orderTiles(''), null);
});

test('shuffledOrder(): every tile once, never the sentence order', () => {
  const tiles = ['我', '从来没', '去过', '那里'];
  for (let s = 1; s < 40; s++) {
    const o = shuffledOrder(tiles, seeded(s));
    assert.deepEqual([...o].sort(), [0, 1, 2, 3]);
    assert.notEqual(o.map((i) => tiles[i]).join(''), tiles.join(''));
  }
});

test('gradeOrder(): right only when complete and reading as the sentence; marks each placed tile', () => {
  const tiles = ['我', '从来没', '去过', '那里'];
  assert.deepEqual(gradeOrder(tiles, [0, 1, 2, 3]), { ok: true, each: [true, true, true, true] });
  assert.deepEqual(gradeOrder(tiles, [0, 2, 1, 3]), { ok: false, each: [true, false, false, true] });
  assert.equal(gradeOrder(tiles, [0, 1, 2]).ok, false);
  // two tiles with the same text may be swapped
  const same = ['一', '天', '一', '天'];
  assert.equal(gradeOrder(same, [2, 1, 0, 3]).ok, true);
});
