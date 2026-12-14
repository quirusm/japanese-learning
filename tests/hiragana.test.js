const {test} = require('node:test');
const assert = require('node:assert/strict');
const E = require('../engine.js');
require('../hiragana.js');
const H = globalThis.JPHiragana;

test('46 unique characters, and every word can be decoded from the lessons so far', () => {
  const taught = new Set();
  for (const group of H.groups) {
    assert.ok(group.chars.length <= 3);
    for (const ch of group.chars) {
      assert.ok(!taught.has(ch));
      taught.add(ch);
    }
    assert.ok([...group.word].every(ch => taught.has(ch)));
    assert.equal([...group.word].map(ch => H.sounds[ch]).join(''), group.reading);
  }
  assert.equal(taught.size,46);
});

test('every saved lesson resumes, and quiz distractors have distinct sounds', () => {
  const p = H.fresh();
  for (const [i,group] of H.groups.entries()) {
    H.begin(p,i,E);
    for (const [cursor,step] of p.round.steps.entries()) {
      p.round.cursor = cursor;
      assert.ok(H.valid(JSON.parse(JSON.stringify(p))));
      if (step.options) {
        assert.ok(step.options.includes(step.ch));
        assert.equal(new Set(step.options.map(ch=>H.sounds[ch])).size,step.options.length);
      }
    }
    p.completed++;
    group.chars.forEach(ch=>p.cards[ch]=E.introduced());
    p.round=null;
  }
  assert.ok(H.valid(p));
  H.begin(p,null,E);
  assert.equal(p.round.steps.length,12);
  assert.ok(H.valid(p));
  p.round.cursor=99;
  assert.ok(!H.valid(p));
});
