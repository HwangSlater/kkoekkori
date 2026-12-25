// 같은 이름의 여러 표기를 묶어 각 답의 이름 목록(names)에 채운다: 타이거 JK = Tiger JK, 비욘세 = Beyoncé, 컨택트 = Arrival.
// 그러면 어느 표기로 찾아도 들킨 곳 수가 같다. 묶는 근거는 일곱이다
//   1. 답에 「비욘세(Beyoncé)」처럼 나란히 적혀 있고 읽는 소리가 가깝다
//   2. 나란히 적혀 있고 소리는 다르지만, 둘 다 서로를 가장 자주 함께 적힌 짝으로 둔다(방탄소년단 = BTS)
//   3. GenRank 는 Tiger JK 로 뽑았는데 본문에는 타이거 JK 라고만 적혀 있다
//   4. 따로 적혀 있어도 자음의 차례가 같고 소리가 거의 똑같다(긴 이름은 조금 넉넉하게)
//   5. 지역 이름에 도, 시, 군이 붙었다(제주 = 제주도)
//   6. 책, 영화, 게임 이름에 「시리즈」가 붙었다(해리 포터 = 해리 포터 시리즈)
//   7. 위키백과에서 한 문서를 가리킨다(리그 오브 레전드 = League of Legends). nicknames.mjs 의 same
import '../site/sound.js';

const { Sound } = globalThis;
const BESIDE = 0.2, APART = 0.03, LONGER = 0.06, MANY = 5, NEARLY = 0.05, WRITTEN = 0.07, LEAST = 3, TWICE = 2, THRICE = 3, OFTEN = 5, SHARE = 0.5, LONG = 4, CROWD = 14;
const TITLED = new Set(['영화', '책']); // 괄호 안에 원제를 적는 종류
const TOGETHER = { 카페: '카페', 맛집: '카페' }; // 함께 찾는 종류. DB 의 private.together 와 같다
const PLACES = new Set(['섬', '여행지']), PLACE_END = ['도', '시', '군'];
const STORIES = ['책', '영화', '게임', '만화', '방송'], SERIES = /\s+(?:시리즈|series)$/i;
const NOISE = /^https?|^www|\bdiscs?\b|\d+disc|blu-?ray|\buhd\b|^[\d.,\s]+(?:k?m|cm|kg|%)?$/i; // 링크, 음반과 디스크 규격, 높이
const KO = "[가-힣A-Za-z0-9][가-힣A-Za-z0-9 ·&:!'’.-]{0,28}[가-힣A-Za-z0-9!]|[가-힣]", EN = "[A-Za-zÀ-ž0-9][A-Za-zÀ-ž0-9 &:!?$*'’.,+-]{0,48}[A-Za-zÀ-ž0-9.!?+]";
const CLOSE = '(?:\\*\\*|[』」》〉>\\]"”’])*', OPEN = '(?:\\*\\*|[『「《〈<\\["“‘])*', REST = '(?:\\s*[,/·:;][^()（）]*)?';
const BOTH = [new RegExp(`(${KO})${CLOSE}\\s?[(（]${OPEN}(${EN}?)${CLOSE}${REST}[)）]`, 'g'), new RegExp(`(${EN})${CLOSE}\\s?[(（]${OPEN}(${KO}?)${CLOSE}${REST}[)）]`, 'g')];
const PARTICLE = '(?:은|는|이|가|을|를|의|도|와|과|에|로|으로|만|나|이나|랑|이랑|하고|에서|에게|까지|부터|처럼|보다|마다|에는|에도|로는|이고|이며|이란|이라|라고|이라고|라는|이라는|요|이요|예요|이에요|입니다)?(?![가-힣A-Za-z0-9])';
const AFTER = new RegExp(`^${PARTICLE}`), LETTER = /[가-힣A-Za-zÀ-ž0-9]/, HANGUL = /[가-힣]/, LATIN = /[A-Za-zÀ-ž]/;
export const tidy = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC').replace(/[^가-힣ㄱ-ㅎㅏ-ㅣa-zA-Z0-9一-龥ぁ-んァ-ヶ]/g, '').toLowerCase();
const bare = (s) => s.replace(/\s*\([^()]*\)\s*$/, '').trim(), kindOf = (k) => TOGETHER[k] ?? k;
const links = (s) => s.replace(/\]\(https?:\/\/[^)\s]*\)/g, ']').replace(/https?:\/\/[^\s)\]]+/g, '');
const yearless = (s) => s.replace(/[\s,]*\b(19|20)\d\d\b.*$/, '').replace(/[\s,.:]+$/, '').trim();

// 한글 쪽은 앞에 다른 말이 붙어 오기 쉽다(「또는 루이스 폰시」). 소리가 가장 가까운 뒷부분을 쓰되, 비슷하면 긴 쪽을 고른다
const nearest = (ko, en) => ko.split(/\s+/).map((_, i, all) => all.slice(i).join(' ')).filter((s) => HANGUL.test(s)).map((s) => [Sound.apart(s, en), s]).reduce((a, b) => (a && a[0] <= b[0] + NEARLY ? a : b), null);

// 뽑은 이름이 본문에 없으면, 본문에서 다른 글자로 적힌 같은 소리를 찾는다
const TAIL = /(?:은|는|이|가|을|를|의|도|와|과|에|로|으로|이나|나)$/;
const RUN = 6, once = (s) => s.replace(/(.)\1+/g, '$1'); // RUN: 이어진 낱말 몇 개까지 한 이름으로 볼지
const written = (name, words, keysOf) => {
  const ko = HANGUL.test(name), keys = keysOf(name).filter((k) => Sound.size(k) >= 2), found = new Set(); if (!keys.length) return null;
  const grow = (parts, w) => { const own = keysOf(w), out = new Set(); for (const p of parts) for (const k of own.length ? own : ['']) out.add(once(p + k)); return [...out]; };
  for (let i = 0; i < words.length; i += 1) {
    // 낱말을 하나씩 이어 붙이다가, 찾는 소리의 앞부분과 어긋나면 바로 그만둔다
    let parts = [''];
    for (let n = 0; n < RUN && i + n < words.length; n += 1) {
      const w = words[i + n], cut = w.replace(TAIL, ''), run = (end) => [...words.slice(i, i + n), end].join(' ');
      if (cut !== w && grow(parts, cut).some((k) => keys.includes(k))) found.add(run(cut));
      parts = grow(parts, w).filter((k) => keys.some((z) => z.startsWith(k))); if (!parts.length) break;
      if (parts.some((k) => keys.includes(k))) found.add(run(w));
    }
  }
  const near = [...found].filter((x) => tidy(x).length > 1 && (ko ? !HANGUL.test(x) && LATIN.test(x) : HANGUL.test(x))).map((x) => [ko ? Sound.apart(name, x) : Sound.apart(x, name), x]).sort((x, y) => x[0] - y[0])[0];
  return near && near[0] <= WRITTEN ? near[1] : null;
};

/** 답 묶음을 받아 표기 묶음을 만든다. rows: [{ kind, body, names }], same: 이미 아는 짝 [{ kind, names: [이름, 다른 표기] }] */
export const spellings = (rows, same = []) => {
  const up = new Map(), look = new Map(); // look: 다듬은 표기 → 답에 적힌 표기
  const find = (x) => { let r = x; while (up.get(r) !== r) r = up.get(r); while (up.get(x) !== r) { const n = up.get(x); up.set(x, r); x = n; } return r; };
  const id = (kind, raw) => { const name = raw.replace(/^[^가-힣A-Za-zÀ-ž0-9]+/, ''), k = `${kind}|${tidy(name)}`; if (!up.has(k)) up.set(k, k); if (!look.has(k)) look.set(k, name); return k; };
  const join = (kind, a, b) => { const x = find(id(kind, a)), y = find(id(kind, b)); if (x !== y) up.set(x, y); };

  const names = new Map(); // 종류 → 다듬은 이름 → 적힌 이름
  for (const r of rows) { const k = kindOf(r.kind); if (!names.has(k)) names.set(k, new Map()); for (const n of r.names) { const b = bare(n); if (tidy(b).length > 1) names.get(k).set(tidy(b), b); } }

  const others = new Map(), count = (kind, a, b) => { const k = `${kind}|${tidy(a)}`; if (!others.has(k)) others.set(k, new Map()); const m = others.get(k); m.set(tidy(b), (m.get(tidy(b)) ?? 0) + 1); };
  const beside = [], sounds = new Map(); // sounds: 이름 → 소리가 가까운 짝과 나란히 적힌 횟수
  for (const r of rows) {
    const kind = kindOf(r.kind), seen = new Set();
    for (const [i, re] of BOTH.entries()) for (const m of links(r.body).matchAll(re)) {
      const [ko, en] = (i ? [m[2], m[1]] : [m[1], m[2]])
        .map((s) => yearless(s.replace(/^[\s'’.·:&!-]+/, '').trim())); if (NOISE.test(en) || !HANGUL.test(ko) || !LATIN.test(en) || HANGUL.test(en) || tidy(en).length < 2) continue;
      const near = nearest(ko, en);
      if (near && near[0] <= BESIDE && tidy(near[1]).length > 1) { join(kind, near[1], en); for (const s of [near[1], en]) { const k = `${kind}|${tidy(s)}`; sounds.set(k, (sounds.get(k) ?? 0) + 1); } continue; }
      const once = `${tidy(ko)}|${tidy(en)}`; if (seen.has(once)) continue; seen.add(once); count(kind, ko, en); count(kind, en, ko); beside.push([kind, ko, en]);
    }
  }
  const best = (kind, a) => [...(others.get(`${kind}|${tidy(a)}`) ?? [])].sort((x, y) => y[1] - x[1])[0];
  for (const [kind, ko, en] of beside) {
    const a = best(kind, ko), b = best(kind, en), known = names.get(kind);
    if (a[0] === tidy(en) && b[0] === tidy(ko) && [ko, en].every((s) => a[1] >= THRICE * (sounds.get(`${kind}|${tidy(s)}`) ?? 0)) && (tidy(en).length > TWICE || a[1] >= OFTEN) && (known.has(tidy(ko)) || known.has(tidy(en))) && (a[1] >= TWICE || (TITLED.has(kind) && known.has(tidy(ko)) && tidy(en).length >= LONG))) join(kind, ko, en);
  }
  const kept = new Map(), keysOf = (x) => { if (!kept.has(x)) kept.set(x, Sound.of(x)); return kept.get(x); };
  for (const r of rows) {
    const flat = tidy(r.body), kind = kindOf(r.kind); let words = null;
    for (const n of new Set(r.names.map(bare))) { if (tidy(n).length < 2 || flat.includes(tidy(n))) continue; words ??= links(r.body).split(/[^가-힣A-Za-zÀ-ž0-9.'’&-]+/).filter(Boolean); const x = written(n, words, keysOf); if (x) join(kind, x, n); }
  }
  for (const [kind, known] of names) {
    const by = new Map(), all = [...known.values()];
    for (const n of all) if (HANGUL.test(n)) for (const k of Sound.of(n)) if (Sound.size(k) >= LEAST) { if (!by.has(k)) by.set(k, []); by.get(k).push(n); }
    for (const en of all) if (!HANGUL.test(en) && LATIN.test(en)) {
      const near = [...new Set(Sound.of(en).flatMap((k) => by.get(k) ?? []))].map((ko) => [Sound.apart(ko, en), ko]).sort((a, b) => a[0] - b[0])[0]; if (near && near[0] <= (Sound.of(near[1]).some((k) => Sound.size(k) >= MANY) ? LONGER : APART)) join(kind, near[1], en);
    }
  }

  // 「도」는 조사이기도 하다(섬들도). 뒤에 다른 조사가 붙은 것(제주도는)만 지역 이름으로 본다
  for (const kind of PLACES) {
    const words = new Map(); for (const r of rows) if (kindOf(r.kind) === kind) for (const w of new Set(r.body.match(/[가-힣]+/g))) for (const end of PLACE_END) { const at = w.lastIndexOf(end); const tail = w.slice(at + 1); if (at > 1 && AFTER.test(tail) && (tail || end !== PLACE_END[0])) { const full = w.slice(0, at + 1); words.set(full, (words.get(full) ?? 0) + 1); } }
    for (const [full, n] of words) { const root = full.slice(0, -1); if (n >= TWICE && names.get(kind)?.has(root)) join(kind, root, full); }
  }

  // 「문명」처럼 짧은 말은 보통 말과 겹쳐서 넘어간다
  for (const kind of STORIES) for (const n of [...(names.get(kind)?.values() ?? [])]) { const root = n.replace(SERIES, ''); if (root !== n && tidy(root).length >= LONG) join(kind, root, n); }

  for (const { kind, names: [a, b] } of same) join(kindOf(kind), a, b);

  const groups = new Map(); for (const k of up.keys()) { const g = find(k); if (!groups.has(g)) groups.set(g, []); groups.get(g).push(k); }
  // GenRank 가 이름으로 뽑은 적이 없는 묶음은 힙합, 피아노 같은 보통 말이다
  return [...groups.values()].filter((g) => g.length > 1 && g.length <= CROWD && g.some((k) => names.get(k.split('|')[0])?.has(k.split('|')[1]))).map((g) => ({ kind: g[0].split('|')[0], names: g.map((k) => look.get(k)) }));
};

/** 답에 없는 표기로 찾았을 때 되물을 수 있게, 이름마다 읽히는 소리를 적는다. DB 의 load_sounds 에 넣는다 */
export const sounds = (rows) => {
  const all = new Map(); for (const r of rows) for (const n of r.names) { const b = bare(n); if (b.length <= 40 && !all.has(tidy(b))) all.set(tidy(b), b); }
  return [...all.values()].map((name) => ({ name, keys: Sound.of(name).filter((k) => Sound.size(k) >= 2 && /^[a-z0-9]{2,60}$/.test(k)) })).filter((x) => x.keys.length);
};

/** 묶음을 답마다 채운다. 돌려주는 것은 채운 rows 의 새 사본이다 */
export const enrich = (rows, groups = spellings(rows)) => {
  const table = new Map(); // 종류 → 첫 두 글자 → 표기들
  groups.forEach((g) => g.names.forEach((name) => { if (!table.has(g.kind)) table.set(g.kind, new Map()); const t = table.get(g.kind), head = name.slice(0, 2).toLowerCase(); if (!t.has(head)) t.set(head, []); t.get(head).push({ name, low: name.toLowerCase(), key: tidy(name), group: g }); }));
  const inBody = (r) => { // 본문에 낱말로 적힌 표기
    const t = table.get(kindOf(r.kind)), low = r.body.toLowerCase(), out = new Set(); if (!t) return out;
    for (let i = 0; i < low.length - 1; i += 1) { const list = t.get(low.slice(i, i + 2)); if (!list || (i && LETTER.test(low[i - 1]))) continue; for (const x of list) if (low.startsWith(x.low, i) && AFTER.test(r.body.slice(i + x.low.length, i + x.low.length + 12))) out.add(x); }
    return out;
  };
  const found = rows.map((r) => ({ r, keys: new Set(r.names.map((n) => tidy(bare(n)))), body: inBody(r) }));
  // 짧은 말은 문장 속에서 다른 뜻으로도 쓰인다. 절반은 이름으로 쓰여야 본문의 글자도 그 이름으로 본다
  const uses = new Map(); for (const f of found) for (const x of f.body) { const k = x.group.kind + x.key, u = uses.get(k) ?? [0, 0]; u[0] += 1; if (f.keys.has(x.key) || x.group.names.some((n) => f.keys.has(tidy(n)))) u[1] += 1; uses.set(k, u); }
  const trusted = (x) => { if (x.key.length >= LONG && !/^\d+$/.test(x.key)) return true; const [all, named] = uses.get(x.group.kind + x.key); return named >= all * SHARE; };
  const byKey = new Map(); groups.forEach((g) => g.names.forEach((n) => byKey.set(`${g.kind}|${tidy(n)}`, g)));
  return found.map(({ r, keys, body }) => {
    const hit = new Set([...keys].map((k) => byKey.get(`${kindOf(r.kind)}|${k}`)).filter(Boolean)); for (const x of body) if (trusted(x)) hit.add(x.group);
    return hit.size ? { ...r, names: [...new Set([...r.names, ...[...hit].flatMap((g) => g.names)])] } : r;
  });
};
