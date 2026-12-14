/* Basic hiragana, in reading order. Each word uses only characters taught so far. */
(function (root) {
  'use strict';
  const groups = [
    ['First vowels', 'あいう', 'a i u', 'あい', 'ai', 'love'],
    ['More vowels', 'えお', 'e o', 'いえ', 'ie', 'house'],
    ['K sounds I', 'かきく', 'ka ki ku', 'かき', 'kaki', 'persimmon'],
    ['K sounds II', 'けこ', 'ke ko', 'こえ', 'koe', 'voice'],
    ['S sounds I', 'さしす', 'sa shi su', 'すし', 'sushi', 'sushi'],
    ['S sounds II', 'せそ', 'se so', 'そこ', 'soko', 'there'],
    ['T sounds I', 'たちつ', 'ta chi tsu', 'くつ', 'kutsu', 'shoes'],
    ['T sounds II', 'てと', 'te to', 'て', 'te', 'hand'],
    ['N sounds I', 'なにぬ', 'na ni nu', 'いぬ', 'inu', 'dog'],
    ['N sounds II', 'ねの', 'ne no', 'ねこ', 'neko', 'cat'],
    ['H sounds I', 'はひふ', 'ha hi fu', 'ふね', 'fune', 'boat'],
    ['H sounds II', 'へほ', 'he ho', 'ほし', 'hoshi', 'star'],
    ['M sounds I', 'まみむ', 'ma mi mu', 'みみ', 'mimi', 'ear'],
    ['M sounds II', 'めも', 'me mo', 'もも', 'momo', 'peach'],
    ['Y sounds', 'やゆよ', 'ya yu yo', 'ゆき', 'yuki', 'snow'],
    ['R sounds I', 'らりる', 'ra ri ru', 'さる', 'saru', 'monkey'],
    ['R sounds II', 'れろ', 're ro', 'しろ', 'shiro', 'white'],
    ['Final characters', 'わをん', 'wa o n', 'わたし', 'watashi', 'I / me']
  ].map(([title, chars, readings, word, reading, meaning]) => ({
    title, chars: [...chars], readings: readings.split(' '), word, reading, meaning
  }));
  const sounds = Object.fromEntries(groups.flatMap(g => g.chars.map((ch,i) => [ch,g.readings[i]])));
  const notes = {
    あ:'Open your mouth for a short “ah” sound.',
    い:'Say a short “ee,” as in feet.',
    う:'Say a short “oo” with relaxed lips.',
    え:'Say “eh,” as in the start of egg.',
    お:'Say a short, steady “oh.”',
    を:'This marks the object of a verb. It is written wo in many charts and usually pronounced o.',
    ん:'This nasal sound takes one beat of its own.'
  };
  const label = ch => ch === 'を' ? 'o (particle wo)' : sounds[ch];
  const fresh = () => ({completed:0, cards:{}, round:null});
  function due(progress, now = Date.now()) {
    return Object.keys(progress.cards).filter(ch => progress.cards[ch].due <= now)
      .sort((left,right) => progress.cards[left].due - progress.cards[right].due);
  }
  function begin(progress, index, engine) {
    const review = index === null;
    const group = groups[index];
    const chars = review ? due(progress).slice(0,6) : group.chars;
    if (!chars.length) return;
    const pool = [...new Set([...chars, ...Object.keys(progress.cards)])];
    const steps = [];
    function question(mode, ch) {
      const used = new Set([sounds[ch]]);
      const distractors = engine.shuffle(pool).filter(other => {
        if (used.has(sounds[other])) return false;
        used.add(sounds[other]);
        return true;
      }).slice(0,2);
      return {mode, ch, options:engine.shuffle([ch,...distractors])};
    }
    if (!review) chars.forEach(ch => steps.push({mode:'meet',ch}));
    engine.shuffle(chars).forEach(ch => steps.push(question('read',ch)));
    engine.shuffle(chars).forEach(ch => steps.push(question('listen',ch)));
    if (!review) steps.push({mode:'word'});
    progress.round = {index, steps, cursor:0, misses:[], phase:{}};
  }
  function valid(p) {
    if (!p || !Number.isInteger(p.completed) || p.completed < 0 || p.completed > groups.length ||
        !p.cards || typeof p.cards !== 'object' || Array.isArray(p.cards)) return false;
    const taught = groups.slice(0,p.completed).flatMap(g => g.chars);
    if (Object.keys(p.cards).length !== taught.length || !taught.every(ch =>
      Number.isFinite(p.cards[ch]?.due) && Number.isInteger(p.cards[ch].stage) &&
      p.cards[ch].stage >= 0 && p.cards[ch].stage <= 6 && Number.isFinite(p.cards[ch].reps))) return false;
    const r = p.round;
    if (r === null) return true;
    if (!r || !(r.index === null || (Number.isInteger(r.index) && groups[r.index] && r.index <= p.completed)) ||
        !Array.isArray(r.steps) || r.steps.length > 100 || !Number.isInteger(r.cursor) ||
        r.cursor < 0 || r.cursor >= r.steps.length || !Array.isArray(r.misses) ||
        !r.misses.every(ch => Object.hasOwn(sounds,ch)) || !r.phase || typeof r.phase !== 'object') return false;
    return r.steps.every(s => s && (s.mode === 'word' ? r.index !== null :
      Object.hasOwn(sounds,s.ch) && (s.mode === 'meet' || (['read','listen'].includes(s.mode) &&
        Array.isArray(s.options) && s.options.includes(s.ch) && s.options.every(ch => Object.hasOwn(sounds,ch))))));
  }
  root.JPHiragana = {groups, sounds, notes, label, fresh, due, begin, valid};
})(typeof window === 'undefined' ? globalThis : window);
