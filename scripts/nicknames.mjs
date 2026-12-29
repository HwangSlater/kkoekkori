// 이름의 다른 이름과 같은 이름의 다른 것을 고른다. 근거는 둘이다: fetch_nicknames.mjs 가 받아 둔 위키백과(wiki-names.json)와 직접 적은 목록(supabase/names.json)
//   same      한 문서를 가리키는 두 표기(리그 오브 레전드 = League of Legends). spellings.mjs 가 하나로 묶어 센다
//   nicknames 답에 없는 줄임말과 영어 제목 → 답에 적힌 이름. 화면이 그 이름으로 되묻는다
//   homonyms  제목만 같은 다른 작품(만화 킹덤과 드라마 킹덤). 종류마다 따로 센다. 위키백과의 동음이의 문서에는 소설과 그 영화도 함께 있어서, 확인하고 직접 적은 것만 쓴다
//   chains    전국에 있는 체인. 카페와 맛집은 도시마다 따로 세지만 체인은 함께 센다. 「코지하우스 진주점」처럼 여러 도시에 지점이 적힌 가게와 직접 적은 것
//   tools     어디서 보고 어디서 예약하는지로 적힌 이름과, 그 종류에서는 다른 작품이나 지나가는 말로 나온 이름(웹툰 「악녀는 모래시계를 되돌린다」의 모래시계). 그 종류에서는 추천으로 세지 않는다
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { trimmed } from './answers.mjs';
import { tidy } from './spellings.mjs';
import '../site/sound.js';

globalThis.window ??= {}; await import('../site/kinds.js');
const { KINDS } = globalThis.window, HAND = JSON.parse(readFileSync(new URL('../supabase/names.json', import.meta.url), 'utf8')), SHORT = 3, COMMON = 5; // COMMON: 답 이만큼에 나오면 흔한 말로 본다. SHORT: 무엇인지 적히지 않은 문서는 이보다 짧은 이름이면 다른 것일 수 있어 쓰지 않는다
const bare = (title) => title.replace(/\s*\([^()]*\)$/, '').trim();
// 「유퀴즈」는 「유 퀴즈 온 더 블럭」의 글자를 차례대로 쓴 줄임말이다. 「에어팟 프로」처럼 더 긴 것은 다른 물건이라 묶지 않는다
const cutOf = (short, long) => { let at = 0; for (const c of long) if (c === short[at]) at += 1; return short.length < long.length && at === short.length; };

// 물건이나 회사의 넘겨주기 문서에는 다른 것도 섞여 있다(휘센 → LG전자, 로켓배송 → 쿠팡). 글자나 소리가 비슷한 것만 다른 이름으로 본다
const STORY = new Set(['책', '영화', '음악', '게임', '만화', '방송', '인물']), TITLED = new Set(['책', '영화', '게임', '만화', '방송']), MAKER = /(가|가수|감독|배우|시인|인물)$/, // 책 이름이 지은이 문서로 이어지는 것(달 샤베트 → 백희나)은 다른 이름이 아니다
  NEAR = 0.34, HEARD = 0.2;
const edits = (a, b) => { let row = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i += 1) { const next = [i]; for (let j = 1; j <= b.length; j += 1) next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); row = next; } return row[b.length]; };
const alike = (nick, name) => { const a = tidy(nick), b = tidy(name), [ka, kb] = [nick, name].map((x) => /[가-힣]/.test(x)); if (ka !== kb) return globalThis.Sound.apart(ka ? nick : name, ka ? name : nick) <= HEARD; return cutOf(a, b) || (Math.min(a.length, b.length) >= SHORT && edits(a, b) / Math.max(a.length, b.length) <= NEAR); };

// 이름만 같은 가게(진미식당은 스물여섯 도시에 있다)는 지점 이름이 붙지 않는다. 지점이 이만큼의 도시에 적혀 있으면 체인으로 본다
const BRANCHES = 3, SHOPS = new Set(['카페', '맛집']), cityOf = (slug) => { const town = slug.split('--')[1] ?? ''; return town.startsWith('gg-') ? town : town.split('-')[0]; };
const chainsOf = (rows) => {
  const shops = new Map(); // 다듬은 이름 → { name, all(나온 도시), at(지점이 적힌 도시) }
  const each = (act) => { for (const r of rows) { const city = SHOPS.has(r.kind) && cityOf(r.slug); if (city) for (const n of r.names) { const { bare: whole, core } = trimmed(n, r.kind), k = tidy(core); if (k.length > 1) act(k, core, whole, city, r.body); } } };
  each((k, name, whole, city) => { const x = shops.get(k) ?? { name, all: new Set(), at: new Set() }; x.all.add(city); shops.set(k, x); });
  each((k, name, whole, city, body) => { const x = shops.get(k); if (x.all.size < BRANCHES || x.at.has(city)) return; if ((/점$/.test(whole) && tidy(whole) !== k) || new RegExp(`${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(\\s[가-힣0-9]{1,8})?\\s?[가-힣0-9A-Za-z]{1,10}점(?![가-힣])`).test(body)) x.at.add(city); });
  return [...shops.values()].filter((x) => x.at.size >= BRANCHES).map((x) => x.name);
};

/** rows: 받은 답, source: 답 폴더(wiki-names.json 이 없으면 직접 적은 목록만 쓴다) */
export const words = (rows, source) => {
  const file = statSync(source).isDirectory() ? join(source, 'wiki-names.json') : '', wiki = file && existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};
  if (!Object.keys(wiki).length) console.warn('위키백과에서 받은 이름(wiki-names.json)이 없어서 직접 적은 줄임말만 써요. scripts/fetch_nicknames.mjs 를 먼저 돌리면 더 많이 이어져요');
  const names = new Map(); // 다듬은 이름 → { name, ais, kinds }
  for (const r of rows) for (const n of r.names) { const { core } = trimmed(n, r.kind), k = tidy(core); if (k.length < 2) continue; const x = names.get(k) ?? { key: k, name: core, ais: new Set(), kinds: new Set() }; x.ais.add(r.ai); x.kinds.add(r.kind); names.set(k, x); }

  const pages = new Map(); // pages: 문서 제목 → 그 문서로 이어진 이름들
  for (const [name, page] of Object.entries(wiki)) {
    const mine = names.get(tidy(name)) ?? names.get(tidy(bare(name))); if (!page || page.many || !mine) continue; // 「벌새 (영화)」로 물은 것은 「벌새」의 문서다
    const about = `${page.title} ${page.about}`, fits = page.about || page.title.endsWith(')') ? [...mine.kinds].some((k) => KINDS[k]?.wiki?.test(about)) : mine.key.length >= SHORT && [bare(page.title), bare(page.en ?? '')].some((t) => tidy(t) === mine.key); if (!fits) continue;
    const p = pages.get(page.title) ?? { ...page, title: bare(page.title), en: bare(page.en ?? ''), of: Object.keys(KINDS).filter((k) => KINDS[k].wiki?.test(about)), members: [] }; p.members.push(mine); pages.set(page.title, p);
  }
  const same = [], nicknames = new Map(), loose = new Set(), call = (nick, name) => { const k = tidy(nick); if (k !== tidy(name) && !nicknames.has(k)) nicknames.set(k, [nick, name]); };
  // 같은 제목의 작품이 둘이면(1960년과 2005년의 「달콤한 인생」, 「The Killer」인 첩혈쌍웅과 더 킬러) 어느 쪽인지 몰라서 묶지 않는다
  const count = (keysOf) => { const m = new Map(); for (const [title, p] of pages) for (const k of keysOf(p)) m.set(k, (m.get(k) ?? new Set()).add(title)); return (k) => (m.get(k)?.size ?? 0) > 1; };
  const twice = count((p) => [...p.members.map((x) => x.key), tidy(p.en)].flatMap((k) => p.of.map((kind) => `${kind} ${k}`))); // 소설과 그 영화처럼 종류가 다른 것은 괜찮다
  const pair = (a, b) => { for (const kind of a.kinds) if (b.kinds.has(kind) && ![a, b].some((x) => twice(`${kind} ${x.key}`))) same.push({ kind, names: [a.name, b.name] }); };
  for (const [name, list] of Object.entries(HAND.nicknames)) for (const nick of list) { call(nick, name); const a = names.get(tidy(name)), b = names.get(tidy(nick)); if (a && b && b.key.length >= SHORT && cutOf(b.key, a.key)) pair(a, b); }
  for (const p of pages.values()) {
    // 문서 제목과 같은 이름을 앞에 세운다. 없으면 가장 많은 AI 가 말한 이름
    const key = tidy(p.title), main = [...p.members].sort((a, b) => (b.key === key) - (a.key === key) || (b.key === tidy(p.en)) - (a.key === tidy(p.en)) || b.ais.size - a.ais.size)[0]; if (![key, tidy(p.en)].includes(main.key) && !p.from.some((f) => tidy(f) === main.key)) continue;
    for (const x of p.members) if (x !== main) {
      if (x.key === tidy(p.en) || x.key === key || cutOf(x.key, main.key)) pair(main, x);
      else if (!MAKER.test(p.about) && [...x.kinds].some((k) => TITLED.has(k) && main.kinds.has(k))) call(x.name, main.name); // 옛 제목이나 다른 번역 제목(상실의 시대 → 노르웨이의 숲). 함께 세지는 않고, 더 많이 나온 쪽을 화면이 물어본다
    }
    const story = [...main.kinds].some((k) => STORY.has(k)), own = [key, tidy(p.en)].includes(main.key) || alike(main.name, p.title); // own: 문서가 그 이름의 것인지. 다른 것의 문서로 이어진 이름(베이스캠프 → 등산)이면 문서 제목은 다른 이름이 아니다
    // 한 곳만 말해서 위키백과에 묻지 않은 이름도 문서의 제목이나 영어 제목과 같으면 같은 이름이다(League of Legends). 회사 문서로 이어지는 상표(페리페라 → 클리오)는 아니다
    if (own) for (const nick of [p.title, p.en]) { const x = names.get(tidy(nick ?? '')); if (x && x !== main && !p.members.includes(x)) pair(main, x); }
    for (const nick of [p.title, p.en, ...p.from.map(bare)]) if (tidy(nick ?? '').length > 1 && !names.has(tidy(nick))) { const near = (own && (nick === p.title || nick === p.en)) || alike(nick, main.name); if (near || story) { if (!near && !nicknames.has(tidy(nick))) loose.add(tidy(nick)); call(nick, main.name); } }
  }
  // 작품의 넘겨주기 문서에는 등장인물이나 낱말도 있다(등산 → 베이스캠프). 글자가 안 닮았는데 답에 자주 나오는 말이면 뺀다
  const heard = new Map(); for (const r of rows) for (const w of new Set(r.body.toLowerCase().match(/[가-힣a-z0-9]+/g))) if (loose.has(w)) heard.set(w, (heard.get(w) ?? 0) + 1);
  for (const [w, n] of heard) if (n >= COMMON) nicknames.delete(w);
  const many = new Set(HAND.apart.map(tidy)), alias = [...nicknames.values()].filter(([nick, name]) => many.has(tidy(name)) && !/[가-힣]/.test(nick)).map(([nick]) => nick); // Kingdom 은 킹덤처럼 여럿이다
  return { same, chains: [...HAND.chains, ...chainsOf(rows)], homonyms: [...HAND.apart, ...alias], nicknames: [...nicknames.values()], tools: HAND.tools.flatMap(({ kinds, names: list }) => list.map((n) => [n, kinds])).reduce((out, [n, kinds]) => { const had = out.find((x) => tidy(x[0]) === tidy(n)); if (had) had[1] = [...new Set([...had[1], ...kinds])]; else out.push([n, [...kinds]]); return out; }, []) };
};
