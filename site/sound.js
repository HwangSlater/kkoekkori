// 한글로 적은 이름과 영문 이름이 같은 소리인지 본다: 타이거 JK = Tiger JK, 비욘세 = Beyoncé.
// 먼저 자음의 차례가 같은 것만 추리고(of), 그다음 모음까지 나란히 맞춰 얼마나 다른지 잰다(apart).
// 화면(app.js)과 답을 넣는 도구(scripts/spellings.mjs)가 함께 쓴다
globalThis.Sound = (() => {
  const MOST = 96, GA = 0xac00, HIH = 0xd7a3, TAILS = 28, VOWELS = 21;
  // ── 한글: 첫소리와 받침을 여덟 무리로 ─────────────────
  const HEAD = ['k', 'k', 'n', 't', 't', 'l', 'm', 'p', 'p', 's', 's', '', 'c', 'c', 'c', 'k', 't', 'p', 'h'];
  const TAIL = ['', 'k', 'k', 'k', 'n', 'n', 'n', 't', 'l', 'k', 'm', 'l', 'l', 'l', 'p', 'l', 'm', 'p', 'p', 't', 't', 'n', 't', 't', 'k', 't', 'p', 't'];
  // 영문 글자 하나하나를 읽은 이름: JK 를 「제이케이」로 적은 것
  const SPELL = { a: '에이', b: '비', c: '씨', d: '디', e: '이', f: '에프', g: '지', h: '에이치', i: '아이', j: '제이', k: '케이', l: '엘', m: '엠', n: '엔', o: '오', p: '피', q: '큐', r: '알', s: '에스', t: '티', u: '유', v: '브이', w: '더블유', x: '엑스', y: '와이', z: '제트' };
  const squeeze = (s) => s.replace(/(.)\1+/g, '$1');
  const hangul = (word) => [...word].map((c) => { const n = c.codePointAt(0) - GA; return c < '가' || c.codePointAt(0) > HIH ? '' : HEAD[Math.floor(n / TAILS / VOWELS)] + TAIL[n % TAILS]; }).join('');

  // ── 영문: 앞에서부터 가장 긴 것을 고른다. 소리가 여럿이면 | 로 나눈다 ─
  const RULES = [
    ['tion', 'sn|cn'], ['sion', 'sn|cn'], ['ture', 'c|cl'], ['tsch', 'c'], ['sch', 's|sk'], ['tch', 'c'], ['eaux', ''], ['eau', ''], ['ough', '|p|k'], ['augh', '|p'], ['igh', ''], ['eigh', ''], ['kn(?=[a-z])', 'n|kn'], ['wr', 'l'], ['mb$', 'm|mp'],
    ['ph', 'p'], ['sh', 's'], ['ch', 'c|k|s'], ['th', 's|t|'], ['gh', 'k|'], ['ck', 'k'], ['cc(?=[eiy])', 'c|ks'], ['sc(?=[eiy])', 's|sk'], ['x$', 'ks|'], ['^x', 'c|s'], ['x', 'ks|kc|s|h'], ['qu', 'k'], ['ts$', 'c|ts|tc'], ['ds$', 'c|tc|ts'], ['zz', 'c|tc|s'],
    ['ng(?=[aeiouylr])', 'nk|n'], ['ng', 'n'], ['nk', 'nk'], ['gn', 'n|kn'], ['ll', 'l|'], ['gg', 'k|c'], ['ss', 's'],
    ['c(?=[eiy])', 's|c|k'], ['g(?=[eiy])', 'c|k|h'], ['jj', 'c'], ['j', 'c|h|'], ['z', 'c|s'], ['s$', 's|c|'], ['s(?=[aeiouymnl])', 's|c'], ['s', 's'], ['c', 'k'], ['g$', 'k|'], ['g', 'k'], ['k', 'k'], ['q', 'k'], ['d', 't'], ['t$', 't|'], ['t(?=i[aou])', 't|c|s'], ['t', 't'], ['p$', 'p|'], ['[bpfv]', 'p'], ['m', 'm'], ['n', 'n'],
    ['l(?=[km]$)', 'l|'], ['l', 'l'], ['rr', 'l'], ['r(?=[aeiouy])', 'l'], ['r', '|l'], ['^h', 'h|'], ['h(?=[aeiouy])', 'h|'], ['h', ''],
  ].map(([at, to]) => [new RegExp(at.startsWith('^') ? at : `^(?:${at})`), at.startsWith('^'), to.split('|')]);
  const mix = (a, b) => { const out = new Set(); for (const x of a) for (const y of b) { out.add(squeeze(x + y)); if (out.size >= MOST) return [...out]; } return [...out]; };
  const known = new Map();
  const latin = (word) => {
    if (known.has(word)) return known.get(word);
    let ways = [''];
    for (let i = 0; i < word.length;) {
      const rest = word.slice(i), rule = RULES.find(([re, first]) => (!first || i === 0) && re.test(rest));
      if (!rule) { i += 1; continue; }
      ways = mix(ways, rule[2]); i += rest.match(rule[0])[0].length;
    }
    known.set(word, ways); return ways;
  };
  const spelled = (word) => [hangul([...word].map((c) => SPELL[c] ?? '').join(''))];

  // ── 이름 하나가 될 수 있는 소리 모두 ──────────────────
  const plain = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC');
  const ways = (name) => {
    const words = plain(name).replace(/[’'‘.]/g, '').replace(/&/g, ' and ').match(/[가-힣]+|[A-Za-z]+|[0-9]+/g) ?? [];
    return words.reduce((all, w) => {
      if (/[가-힣]/.test(w)) return mix(all, [hangul(w)]);
      if (/[0-9]/.test(w)) return mix(all, [w]);
      const low = w.toLowerCase(), cap = w === w.toUpperCase() && w.length <= 4;
      return mix(all, [...latin(low), ...(cap ? spelled(low) : [])]);
    }, ['']);
  };
  const of = (name) => [...new Set(ways(name))].filter(Boolean);
  // 숫자를 뺀 자음이 몇 개인지. 적으면 다른 이름과 겹치기 쉽다
  const size = (key) => key.replace(/[0-9]/g, '').length;
  const meets = (a, b) => { const all = new Set(of(b)); return of(a).some((k) => all.has(k)); };

  // ── 얼마나 다르게 읽히는지 ────────────────────────────
  // 한글을 첫소리, 모음, 받침으로 풀어 영문과 나란히 맞춘다. 안 맞는 만큼 더해 길이로 나눈다: 0 이면 똑같이 읽힌다
  const list = (text) => Object.fromEntries(text.trim().split(/\s+/).map((x) => { const [s, c] = x.split(':'); return [s === '_' ? '' : s, Number(c ?? 0)]; }));
  const FIRST = {
    k: list('g k c gg ck kk q ch:.1 kh gh cc que:.1'), n: list('n nn kn gn'), t: list('d t th dd tt dh'), l: list('r l rr ll wr rh'), m: list('m mm'), p: list('b v p f ph bb pp ff vv w:.4'),
    s: list('s sh ss sc c th sch ch:.2 z:.3 x:.2 t:.4 ps:.1 sz:.1'), c: list('j z ch g:.1 s:.2 zh dg zz tch c:.2 t:.3 ts cz q:.2 tz x:.2 ds:.1 ti:.2 tt:.3 cc:.2'), h: list('h wh j:.2 x:.3 f:.4 ch:.3 g:.4 kh:.2'),
  };
  const LAST = {
    k: list('k c ck g x:.2 q ch:.1 ke que gg kk ke:0 lk:.1 gue'), n: list('n nn ne nd:.1 nt:.1 m:.4 en:.2 on:.2'), t: list('t tt te s:.1 ss d dd th ght st:.2 ts:.2 z:.3 de:.1'), l: list('l ll le r:.1 el:.1 al:.2 lle rl:.1'),
    m: list('m mm me mb n:.4 mn'), p: list('p b pp f:.1 v:.1 pe be ve:.1 pt:.2'), g: list('ng n nk:.2 m:.5 nn gn:.2 g:.5'),
  };
  // 모음 스물하나: ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ
  const MIDDLE = [
    list('a ah aa ar u:.1 o:.1 er:.2 ow:.3 au:.3 i:.3 ea:.3 _:.6 e:.4'), list('a ae ai ay e ei ar:.3 ea:.1 ie:.4 i:.4 _:.6'), list('ya ia:.1 yah ja:.1 _:.7 a:.3'), list('yae ya ye _:.7 e:.4'), list('u eo er ur ir e:.1 o:.1 a:.1 or ar:.2 ear ou:.1 re:.2 io:.2 ea:.3 i:.3 er:0 our:.1 _:.5 oo:.3 ure:.2'),
    list('e ae ai ay a:.1 ea ei ey eh ie:.2 i:.3 ee:.4 et:.1 ez:.1 es:.2 er:.3 er:.2 _:.6 air:.1 ere:.1'), list('yeo you yu:.1 yo:.1 io:.1 ea:.3 u:.3 yer:.1 ue:.2 e:.4 _:.6'), list('ye yae ie:.2 e:.2 _:.6'), list('o oh oa ow au aw or oo:.2 ou eau ough:.1 oe:.2 a:.3 u:.3 eo:.4 al:.3 ore:.1 oor:.1 eaux:.1 aux:.1 _:.6'), list('wa ua oa oi:.1 wha:.1 o:.4 _:.7'), list('wae wai we ue oi:.3 _:.7'),
    list('oe we oi ue:.1 ui:.3 eu:.2 o:.3 e:.4 _:.7'), list('yo yoh io:.1 eo:.2 o:.4 _:.7'), list('u oo ou w ew ue o:.2 wo:.1 eu:.2 uh:.1 oe:.3 ough:.1 y:.4 ur:.2 _:.5'), list('wo wa:.1 wh:.3 wor:.1 ur:.4 war:.1 ua:.2 _:.7 o:.4 ou:.4'), list('we whe wai:.1 wa:.2 ue:.1 way:.1 _:.7 e:.4'), list('wi ui wee whi wea:.1 whee ue:.2 uy:.2 oui:.1 we:.3 i:.4 _:.7'),
    list('yu you u eu ew iu ue yoo:.1 oo:.3 ui:.3 y:.4 _:.6 iew:.1'), list('_ eu u:.1 e:.1 er:.2 i:.3 o:.2 a:.3 ue:.1 y:.3 eo:.3'), list('ui eui ee:.3 i:.2 e:.3 _:.6'), list('i e ee ea y ie ei ey ih ii eey:.1 ea:0 igh:.4 a:.4 u:.4 it:.2 is:.2 ye:.2 yi _:.35 oe:.3 ui:.2 ea:0'),
  ];
  // 이어진 두 모음을 영문 하나로 적는 것: 타이거의 아이 = i, 데이의 에이 = a, 아웃의 아우 = ou. 번호는 MIDDLE 의 차례
  const PAIR = { '0,20': list('i y ai ie igh uy eye ei:.1 ye:.1'), '5,20': list('a ai ay ei ey e:.2 ae'), '1,20': list('a ai ay'), '8,13': list('o ow oa oe'), '0,13': list('ou ow au ao') };
  const SKIP = { r: 0.15, e: 0.12, h: 0.15, ' ': 0, w: 0.35, y: 0.4, i: 0.45, a: 0.45, o: 0.45, u: 0.4, g: 0.5, t: 0.4, d: 0.5, p: 0.6, s: 0.6, l: 0.5, k: 0.5, b: 0.6 }; // 안 읽힌 영문 글자
  const LONGEST = 4, OTHER = 1;
  const parts = (s) => [...s].flatMap((c) => {
    if (!/[가-힣]/.test(c)) return /\s/.test(c) ? [] : [{ is: c.toLowerCase() }];
    const n = c.codePointAt(0) - GA, a = HEAD[Math.floor(n / TAILS / VOWELS)], b = Math.floor(n / TAILS) % VOWELS, z = n % TAILS, out = [];
    if (a) out.push({ to: FIRST[a], miss: OTHER }); out.push({ to: MIDDLE[b], miss: MIDDLE[b][''] ?? OTHER, at: b, open: !a });
    if (z) out.push({ to: LAST[z === 21 ? 'g' : TAIL[z]], miss: 0.7 }); return out;
  });
  const EN_DIGIT = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
  const SOFTEN = [[/x/g, 'ks'], [/qu/g, 'kw'], [/[ts]ion/g, 'shon'], [/ture\b/g, 'cher'], [/igh/g, 'ai'], [/(.)\1{2,}/g, '$1$1']];
  // 영문 하나를 읽는 여러 방법: 그대로, 큰 글자를 하나씩 읽기(JK), 숫자를 영어로 읽기(DAY6)
  const reads = (name) => {
    const words = plain(name).replace(/[’'‘.]/g, '').replace(/&/g, ' and ').replace(/([0-9]+)/g, ' $1 ').match(/[A-Za-z]+|[0-9]+/g) ?? [];
    const alt = words.map((w) => { const low = w.toLowerCase(); if (/[0-9]/.test(w)) return w.length === 1 ? [w, EN_DIGIT[Number(w)]] : [w]; return w === w.toUpperCase() && w.length <= 4 ? [low, [...low].map((c) => SPELL[c]).join('')] : [low]; });
    const all = alt.reduce((out, ws) => out.flatMap((o) => ws.map((x) => [...o, x])).slice(0, 8), [[]]).map((ws) => ws.join(' '));
    return all.flatMap((s) => { const one = SOFTEN.reduce((x, [re, to]) => x.replace(re, to), s); const bare = one.replace(/^the /, ''); return bare === one ? [one] : [one, bare]; });
  };
  const align = (ko, en) => {
    let row = new Float64Array(en.length + 1), before = null, last = null; for (let j = 1; j <= en.length; j++) row[j] = row[j - 1] + (SKIP[en[j - 1]] ?? 0.8);
    for (const p of ko) {
      const next = new Float64Array(en.length + 1).fill(Infinity);
      for (let j = 0; j <= en.length; j++) {
        next[j] = Math.min(next[j], row[j] + (p.is ? OTHER : p.miss));
        for (let n = 1; n <= LONGEST && j + n <= en.length; n++) { const cost = p.is ? (n === 1 && en[j] === p.is ? 0 : undefined) : p.to[en.slice(j, j + n)]; if (cost !== undefined) next[j + n] = Math.min(next[j + n], row[j] + cost); }
        const two = before && p.open ? PAIR[`${last.at},${p.at}`] : null;
        if (two) for (let n = 1; n <= LONGEST && j + n <= en.length; n++) { const cost = two[en.slice(j, j + n)]; if (cost !== undefined) next[j + n] = Math.min(next[j + n], before[j] + cost); }
        if (j) next[j] = Math.min(next[j], next[j - 1] + (en[j - 1] === en[j - 2] ? 0 : SKIP[en[j - 1]] ?? 0.8));
      }
      before = row; last = p; row = next;
    }
    return row[en.length];
  };
  // 한글이 든 이름과 영문 이름 사이. SPELL 로 읽은 것은 한글끼리라 글자가 같은지만 본다
  const apart = (ko, en) => {
    const p = parts(ko.replace(/[^가-힣A-Za-z0-9]/g, '')), weigh = Math.max(p.length, 2);
    return Math.min(...reads(en).map((s) => {
      if (!/[가-힣]/.test(s)) return align(p, s) / weigh;
      return align(p, s.replace(/[가-힣]+/g, (w) => roman(w))) / weigh;
    }));
  };
  const A = ['g', 'k', 'n', 'd', 't', 'r', 'm', 'b', 'p', 's', 's', '', 'j', 'j', 'ch', 'k', 't', 'p', 'h'], B = ['a', 'ae', 'ya', 'yae', 'eo', 'e', 'yeo', 'ye', 'o', 'wa', 'wae', 'oe', 'yo', 'u', 'wo', 'we', 'wi', 'yu', 'eu', 'ui', 'i'], C = { k: 'k', n: 'n', t: 't', l: 'l', m: 'm', p: 'p' };
  const roman = (w) => [...w].map((c) => { const n = c.codePointAt(0) - GA, z = n % TAILS; return A[Math.floor(n / TAILS / VOWELS)] + B[Math.floor(n / TAILS) % VOWELS] + (z === 21 ? 'ng' : C[TAIL[z]] ?? ''); }).join('');

  // 찾은 이름과 가장 비슷하게 읽히는 이름 하나. 짧은 이름은 우연히 겹치기 쉬워 더 엄하게 본다.
  // LIMIT 의 차례는 자음 수. 받은 답의 이름 4,800개로 재니 상관없는 이름을 내미는 일이 100번에 한 번이 안 됐다
  const LEAST = 2, LIMIT = [0, 0, 0.02, 0.04, 0.08, 0.1], SPREAD = 2.2; // SPREAD: 한글 한 글자가 영문 몇 글자쯤 되는지
  const isKo = (s) => /[가-힣]/.test(s);
  const ask = (name) => { const keys = of(name).filter((k) => size(k) >= LEAST); return keys.length ? { keys, hangul: isKo(name), length: Math.round(name.length * (isKo(name) ? SPREAD : 1 / SPREAD)) } : null; };
  const nearest = (name, list) => {
    const most = LIMIT[Math.min(LIMIT.length - 1, ...of(name).map(size))];
    const best = list.map((x) => [isKo(name) ? apart(name, x) : apart(x, name), x]).sort((a, b) => a[0] - b[0])[0];
    return best && best[0] <= most ? best[1] : null;
  };
  return { of, size, meets, apart, ask, nearest };
})();
