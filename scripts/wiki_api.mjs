// 한국어 위키백과의 공개 API 에 천천히 물어본다. fetch_wiki.mjs(분류에 든 이름)와 build_pages.mjs(이름별 쪽의 소개)가 함께 쓴다
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const API = 'https://ko.wikipedia.org/w/api.php', PAGE = 'https://ko.wikipedia.org/wiki/', AGENT = 'oriole-hide-and-seek/1.0 (static site build script)'; // lint:allow url 위키백과의 공개 API 와 문서 주소. 어떤 프로그램인지만 밝히고 사람 정보는 넣지 않는다
const GAP_MS = 6500, RETRY_MS = 20000, TRIES = 6; // 요청 사이에 쉬는 시간(1분에 열 번을 넘기지 않게), 막혔는데 얼마나 기다리라는 말이 없을 때 기다리는 시간, 다시 묻는 횟수
const AT_ONCE = 20, SHORT = 20, LONG = 160; // 한 번에 물어보는 문서 수(소개 글은 스무 개까지), 소개로 쓸 문장의 길이(SHORT 는 무엇인지 적힌 끝부분의 길이로도 쓴다)

const wait = (ms) => new Promise((r) => { setTimeout(r, ms); });
export const wikiGet = async (ask) => {
  for (let i = 0; i < TRIES; i++) {
    const res = await fetch(`${API}?${new URLSearchParams({ format: 'json', formatversion: 2, maxlag: 5, ...ask })}`, { headers: { 'User-Agent': AGENT } }), body = res.ok ? await res.json() : null;
    await wait(GAP_MS); if (body && !body.error) return body;
    const told = Number(res.headers.get('retry-after')) * 1000; console.log('잠시 쉬었다 다시 물어봐요', res.status, body?.error?.code ?? '', told); await wait(Math.max(told, RETRY_MS) * (i + 1));
  }
  throw new Error('위키백과가 답하지 않아요. 잠시 뒤 다시 돌려 주세요');
};

// 첫 문장만. 「1987년.」이나 「(영어: A. B.)」에서 끊기지 않게, 우리말로 끝난 자리에서 자른다
export const firstOf = (text) => { const flat = text.replace(/\[[^\]]*\]/g, '').replace(/\s+/g, ' ').replace(/\s*\([^()]*\)/g, '').trim(), at = flat.search(/[다요음임]\.(?![0-9A-Za-z])/); return at < 0 ? '' : flat.slice(0, at + 2); };

/** 이름마다 위키백과 문서의 첫 문장. list: [{ name, like(그 종류의 문서에 흔히 적히는 말) }]. 이름이 같아도 다른 것의 문서면(한 줄 설명이 like 에 안 맞으면) 쓰지 않는다. 한 번 물어본 이름은 file 에 적어 두고 다시 묻지 않는다 */
export const introduce = async (list, file) => {
  const kept = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {}, left = list.filter((x) => !(x.name in kept));
  for (let i = 0; i < left.length; i += AT_ONCE) {
    const part = left.slice(i, i + AT_ONCE), { query: q } = await wikiGet({ action: 'query', titles: part.map((x) => x.name).join('|'), redirects: 1, prop: 'extracts|description|pageprops', exintro: 1, explaintext: 1, exlimit: AT_ONCE, ppprop: 'disambiguation' });
    for (const { name, like } of part) {
      let title = name.normalize('NFC'); for (const step of [...(q.normalized ?? []), ...(q.redirects ?? [])]) if (step.from === title) title = step.to;
      const page = q.pages.find((p) => p.title === title), text = page?.extract && !page.pageprops ? firstOf(page.extract) : '';
      kept[name] = text.length >= SHORT && text.length <= LONG && like?.test(page.description || text.slice(-SHORT)) ? { title, text, url: PAGE + encodeURIComponent(title.replaceAll(' ', '_')) } : null;
    }
    writeFileSync(file, JSON.stringify(kept, null, 1));
  }
  return kept;
};
