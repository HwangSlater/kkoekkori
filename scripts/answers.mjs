// 답 묶음(<주>-<종류>.json)을 읽고 이름을 다듬는 일. 답 받기, 넣기, 쪽 만들기가 함께 쓴다
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

export const WEEKS = 4; // DB 의 settings.span 과 같은 값
const AI_COUNT = 6;
const ENOUGH = 0.5, ENOUGH_NOW = 0.9; // 질문을 이만큼은 받은 주만 쓴다. 가장 새로운 주는 화면의 기준이 되므로 거의 다 받아야 쓴다
// 답에 섞여 오는 글이 아닌 표시: 굵은 글씨 표시와 출처 번호(_46kma4f…_40, [1.2.6], [1, 2]), 태그(<b>, <a href=…>, <InlineEntity>)와 지도 카드(<comp>place:58</comp>). <벌새>처럼 제목을 두른 것은 남긴다
const STRAY = /\[강조 표시 (?:시작|끝)\] ?|\s_[\w-]{15,}_\d+(?!\w)(?: (?=[.,]))?|<comp\b[^>]*>[^<]*<\/comp>|<\/?(?:a|b|br|i|strong)(?:\s[^<>\n]*)?\/?>|<\s?\/?InlineEntity>|\s?<citeturn\d+>|\s?\[\d+(?:[.,] ?\d+)+\]/g;
const TABLE = /^[^|\n]+(?: \| [^|\n]*){2,}$/gm; // 양 끝의 줄이 빠진 표(「유튜브 뮤직 | 불가 | 커버·라이브 영상」)는 표로 읽히게 줄을 붙인다
const MARKS = { lt: '<', gt: '>', quot: '"', '#39': "'", nbsp: ' ', amp: '&' }, plain = (s) => s.replace(/&(lt|gt|quot|#39|nbsp|amp);/g, (_, k) => MARKS[k]).replace(STRAY, '').replace(TABLE, '|$&|'); // 답에 섞여 온 &lt; 같은 기호를 글자로 되돌리고, 글이 아닌 표시는 지운다

// 이름에 붙어 온 설명을 뗀다. bare 는 괄호 설명을 뗀 이름(「아몬드 (소설)」의 아몬드), core 는 지역이나 지점까지 뗀 이름(「인천 옹진군 굴업도」의 굴업도, 「프릳츠 도화점」의 프릳츠)
const BRANCH = /^(.+?)\s+\S+점$/, SHOP_TYPE = /(전문|음식|일식|한식|중식|양식|백화|편의|제과|할인|면세|반)점$|(식|요리|퓨전|전통)주점$/;
export const trimmed = (name, kind) => {
  const bare = name.replace(/\s*\([^()]*\)\s*$/, '').trim();
  const core = kind === '섬' ? bare.split(/\s+/).at(-1) : ['카페', '맛집'].includes(kind) && !SHOP_TYPE.test(bare) ? bare.match(BRANCH)?.[1] : null;
  return { bare, core: core || bare };
};

// 폴더면 그 안의 묶음을 모두, 파일이면 그 하나를. 최근 주부터 [{ week, rows }]
export const readAnswers = (source) => {
  const files = statSync(source).isDirectory() ? readdirSync(source).filter((f) => /^\d{4}-\d\d-\d\d-.+\.json$/.test(f)).map((f) => join(source, f)) : [source];
  const byWeek = new Map();
  for (const f of files) { const { week, rows } = JSON.parse(readFileSync(f, 'utf8')); byWeek.set(week, [...(byWeek.get(week) ?? []), ...rows.map((r) => ({ ...r, body: plain(r.body), names: r.names.map(plain) }))]); }
  const list = [...byWeek].map(([week, rows]) => ({ week, rows })).filter((w) => w.rows.length).sort((a, b) => b.week.localeCompare(a.week)).slice(0, WEEKS);
  if (!list.length) throw new Error('답이 없어요');
  // 가장 새로운 주에 AI 6곳의 답이 모두 있어야 「6곳 모두 못 찾았어요」라고 할 수 있다
  const ais = new Set(list[0].rows.map((r) => r.ai)); if (ais.size < AI_COUNT) throw new Error(`${list[0].week} 답이 AI ${AI_COUNT}곳 중 ${ais.size}곳뿐이에요(${[...ais].join(', ')}). 답을 더 받은 뒤에 다시 돌려 주세요`);
  // 덜 받은 주는 뺀다. 몇 개만 받은 주를 넣으면 그 종류를 그 주에도 다 물어본 것처럼 보인다
  const asked = new Map(), most = new Map(), key = (week, kind) => `${week} ${kind}`;
  for (const { week, rows } of list) for (const r of rows) asked.set(key(week, r.kind), (asked.get(key(week, r.kind)) ?? new Set()).add(r.slug));
  for (const [k, slugs] of asked) { const kind = k.slice(k.indexOf(' ') + 1); most.set(kind, Math.max(most.get(kind) ?? 0, slugs.size)); }
  const newest = new Map(); for (const { week, rows } of list) for (const r of rows) if (!newest.has(r.kind)) newest.set(r.kind, week);
  const enough = (week, kind) => asked.get(key(week, kind)).size >= most.get(kind) * (newest.get(kind) === week ? ENOUGH_NOW : ENOUGH);
  for (const [kind, week] of newest) if (!enough(week, kind)) console.warn(`${kind}: ${week} 답을 질문 ${most.get(kind)}개 중 ${asked.get(key(week, kind)).size}개만 받아서 아직 쓰지 않아요`);
  return list.map(({ week, rows }) => ({ week, rows: rows.filter((r) => enough(week, r.kind)) })).filter((w) => w.rows.length);
};
