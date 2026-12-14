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
  // Look up き once and get “ki”. That’s both the reading I see and the name of its audio file.
  const sounds = Object.fromEntries(groups.flatMap(g => g.chars.map((ch,i) => [ch,g.readings[i]])));
  // Most of these sounds follow a pattern. For ka, for example, I can use the k tip and the ah tip
  // together.
  const vowelHints = {
    a:'Open your mouth for “ah,” as in father.',
    i:'Use a clear “ee,” as in feet, with the corners of your lips slightly spread.',
    u:'Use an “oo”-like vowel with your lips relaxed and held close together.',
    e:'Use a steady “eh,” close to the vowel in bed.',
    o:'Round your lips for a steady “oh.” Hold that mouth shape through the end.'
  };
  const consonantHints = {
    k:'Release a light k straight into the vowel.',
    s:'Let a little air hiss through your teeth into the vowel.',
    t:'Touch the ridge behind your upper teeth, then release into the vowel.',
    n:'Touch your tongue behind your upper teeth for n, then open into the vowel.',
    h:'Breathe a soft h into the vowel.',
    m:'Start with your lips closed, then open them into the vowel.',
    y:'Glide from the y in yes straight into the vowel.',
    r:'Tap the tip of your tongue once just behind your upper teeth, then release into the vowel.',
    w:'Begin with a light w and open straight into the vowel.'
  };
  const specialHints = {
    し:'Start close to the sh in she, then finish with a clear “ee.” Say it in one beat.',
    ち:'Start close to the ch in cheek, then finish with “ee.” Keep the whole sound to one beat.',
    つ:'Use the ts at the end of cats to start the sound. Go straight into a relaxed “oo” in the same beat.',
    ふ:'Blow gently between nearly touching lips. Keep your top teeth clear of your lower lip as you move into the vowel.',
    ひ:'Raise the middle of your tongue toward the roof of your mouth. Breathe out gently into an “ee” sound.',
    を:'As an object marker, を sounds like お. Keep your lips rounded and say one steady “oh.” You may see it written wo.',
    ん:'Give the nasal sound a beat of its own. In ほん (hon, book), tap once for ho and once for the final nasal sound.'
  };
  // How would I sound this out in English? This is where shi gets the rough cue “shee”.
  const approx = {
    a:'ah',i:'ee',u:'oo',e:'eh',o:'oh',ka:'kah',ki:'kee',ku:'koo',ke:'keh',ko:'koh',
    sa:'sah',shi:'shee',su:'soo',se:'seh',so:'soh',ta:'tah',chi:'chee',tsu:'tsoo',te:'teh',to:'toh',
    na:'nah',ni:'nee',nu:'noo',ne:'neh',no:'noh',ha:'hah',hi:'hee',fu:'foo',he:'heh',ho:'hoh',
    ma:'mah',mi:'mee',mu:'moo',me:'meh',mo:'moh',ya:'yah',yu:'yoo',yo:'yoh',
    ra:'rah',ri:'ree',ru:'roo',re:'reh',ro:'roh',wa:'wah',n:'a nasal n'
  };
  // How do I actually say this one? Get the rough English sound and the tip for saying it.
  function pronunciation(ch){
    const sound=sounds[ch], vowel=sound.at(-1);
    // For ka, this gives me k and a. For shi, it gives me sh and i.
    const onset=sound.slice(0,-1);
    const hint=specialHints[ch] || [consonantHints[onset],vowelHints[vowel]].filter(Boolean).join(' ');
    return {cue:approx[sound],hint};
  }
  // Show を as “o (particle wo)” so I know why it sounds just like お.
  const label = ch => ch === 'を' ? 'o (particle wo)' : sounds[ch];
  // First time here, so I’ve got zero lessons done, nothing due, and nothing paused.
  const fresh = () => ({completed:0, cards:{}, round:null});
  // Which characters do I owe a review? Start with the ones that have been waiting the longest.
  function due(progress, now = Date.now()) {
    return Object.keys(progress.cards).filter(ch => progress.cards[ch].due <= now)
      .sort((left,right) => progress.cards[left].due - progress.cards[right].due);
  }
  // Set up the whole round now. If I close the app halfway through, I want the same questions when
  // I come back.
  function begin(progress, index, engine) {
    const review = index === null;
    const group = groups[index];
    const chars = review ? due(progress).slice(0,6) : group.chars;
    if (!chars.length) return;
    const pool = [...new Set([...chars, ...Object.keys(progress.cards)])];
    const steps = [];
    // Take the right character, add up to two other choices, then mix up the order.
    function question(mode, ch) {
      // お and を both sound like “o”. If I’m picking by ear, either would be right. Only put one in the
      // choices.
      const used = new Set([sounds[ch]]);
      const distractors = engine.shuffle(pool).filter(other => {
        if (used.has(sounds[other])) return false;
        used.add(sounds[other]);
        return true;
      }).slice(0,2);
      return {mode, ch, options:engine.shuffle([ch,...distractors])};
    }
    // Show me the new characters before asking me to recognize them. If it’s review, I’ve seen them
    // already.
    if (!review) chars.forEach(ch => steps.push({mode:'meet',ch}));
    engine.shuffle(chars).forEach(ch => steps.push(question('read',ch)));
    engine.shuffle(chars).forEach(ch => steps.push(question('listen',ch)));
    if (!review) steps.push({mode:'word'});
    progress.round = {index, steps, cursor:0, misses:[], phase:{}};
  }
  // Can I actually pick up where this save says I left off? Check it before using it.
  function valid(p) {
    if (!p || !Number.isInteger(p.completed) || p.completed < 0 || p.completed > groups.length ||
        !p.cards || typeof p.cards !== 'object' || Array.isArray(p.cards)) return false;
    // If I finished the first group, there should be a review card for each of あ, い, and う. Same
    // idea for every group after that.
    const taught = groups.slice(0,p.completed).flatMap(g => g.chars);
    if (Object.keys(p.cards).length !== taught.length || !taught.every(ch =>
      Number.isFinite(p.cards[ch]?.due) && Number.isInteger(p.cards[ch].stage) &&
      p.cards[ch].stage >= 0 && p.cards[ch].stage <= 6 && Number.isFinite(p.cards[ch].reps))) return false;
    // If I stopped mid-round, make sure the saved step and its choices still make sense before
    // putting it back on screen.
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
  root.JPHiragana = {groups, sounds, pronunciation, label, fresh, due, begin, valid};
})(typeof window === 'undefined' ? globalThis : window);
