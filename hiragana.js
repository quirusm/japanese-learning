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
  // Match each character to its romanized sound so lessons can look up readings and recording filenames.
  const sounds = Object.fromEntries(groups.flatMap(g => g.chars.map((ch,i) => [ch,g.readings[i]])));
  // Build most pronunciation tips from a vowel and a starting consonant. Some sounds need a tip of their own.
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
  // Give beginners a familiar spelling they can say aloud beside the Japanese reading.
  const approx = {
    a:'ah',i:'ee',u:'oo',e:'eh',o:'oh',ka:'kah',ki:'kee',ku:'koo',ke:'keh',ko:'koh',
    sa:'sah',shi:'shee',su:'soo',se:'seh',so:'soh',ta:'tah',chi:'chee',tsu:'tsoo',te:'teh',to:'toh',
    na:'nah',ni:'nee',nu:'noo',ne:'neh',no:'noh',ha:'hah',hi:'hee',fu:'foo',he:'heh',ho:'hoh',
    ma:'mah',mi:'mee',mu:'moo',me:'meh',mo:'moh',ya:'yah',yu:'yoo',yo:'yoh',
    ra:'rah',ri:'ree',ru:'roo',re:'reh',ro:'roh',wa:'wah',n:'a nasal n'
  };
  // Look up a character and return two teaching aids: an approximate sound and how to shape it.
  function pronunciation(ch){
    const sound=sounds[ch], vowel=sound.at(-1);
    // In a reading like ka, the last letter is the vowel and the part before it is the starting sound.
    const onset=sound.slice(0,-1);
    const hint=specialHints[ch] || [consonantHints[onset],vowelHints[vowel]].filter(Boolean).join(' ');
    return {cue:approx[sound],hint};
  }
  // Show the usual reading, with an extra reminder that the particle written wo is pronounced o.
  const label = ch => ch === 'を' ? 'o (particle wo)' : sounds[ch];
  // Create an empty course with no completed lessons, scheduled reviews, or paused round.
  const fresh = () => ({completed:0, cards:{}, round:null});
  // Find the characters ready for review and put the longest-overdue ones first.
  function due(progress, now = Date.now()) {
    return Object.keys(progress.cards).filter(ch => progress.cards[ch].due <= now)
      .sort((left,right) => progress.cards[left].due - progress.cards[right].due);
  }
  // Build the steps for one lesson or review round and save them so a pause keeps the same questions.
  function begin(progress, index, engine) {
    const review = index === null;
    const group = groups[index];
    const chars = review ? due(progress).slice(0,6) : group.chars;
    if (!chars.length) return;
    const pool = [...new Set([...chars, ...Object.keys(progress.cards)])];
    const steps = [];
    // Build one quiz question with the correct character and up to two alternatives.
    function question(mode, ch) {
      // Keep each sound distinct so characters like お and を cannot both match the same recording.
      const used = new Set([sounds[ch]]);
      const distractors = engine.shuffle(pool).filter(other => {
        if (used.has(sounds[other])) return false;
        used.add(sounds[other]);
        return true;
      }).slice(0,2);
      return {mode, ch, options:engine.shuffle([ch,...distractors])};
    }
    // New lessons introduce the shapes before quizzing them. Review rounds go straight to practice.
    if (!review) chars.forEach(ch => steps.push({mode:'meet',ch}));
    engine.shuffle(chars).forEach(ch => steps.push(question('read',ch)));
    engine.shuffle(chars).forEach(ch => steps.push(question('listen',ch)));
    if (!review) steps.push({mode:'word'});
    progress.round = {index, steps, cursor:0, misses:[], phase:{}};
  }
  // Check saved hiragana data before using it to rebuild a lesson or restore a backup.
  function valid(p) {
    if (!p || !Number.isInteger(p.completed) || p.completed < 0 || p.completed > groups.length ||
        !p.cards || typeof p.cards !== 'object' || Array.isArray(p.cards)) return false;
    // Each completed group should have one review card for every character it introduced.
    const taught = groups.slice(0,p.completed).flatMap(g => g.chars);
    if (Object.keys(p.cards).length !== taught.length || !taught.every(ch =>
      Number.isFinite(p.cards[ch]?.due) && Number.isInteger(p.cards[ch].stage) &&
      p.cards[ch].stage >= 0 && p.cards[ch].stage <= 6 && Number.isFinite(p.cards[ch].reps))) return false;
    // A paused round also needs a valid lesson, a current step, and answer choices the app can display.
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
