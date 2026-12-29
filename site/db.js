// 이름 찾기와 다른 사람들 소식. GenRank API 로 받은 답변을 넣어 둔 Supabase 에 찾을 때마다 물어본다. DB 주소를 비운 체험판만 trial.js 에서 가져온다
window.Db = (() => {
  const { url, key } = window.KKO_DB;
  const PICKS = { '쇼코의 미소': '책', 청춘시대: '방송', 실리카겔: '음악', 이재모피자: '맛집', '스타듀 밸리': '게임', '퍼펙트 데이즈': '영화', 학림다방: '카페' }; // 이름 찾기에서 권하는 이름. 휴대폰에는 앞의 넷만 보인다. 결과는 여기 적지 않고 누를 때 찾는다
  const live = Boolean(url && key), WAIT_MS = 8000, EXTRA_MS = 3000, TRIES = 3; // 결과를 기다리는 시간, 없어도 되는 것(비슷한 이름)을 기다리는 시간, 서버가 끊었을 때 묻는 횟수
  let S; const trial = live ? null : new Promise((done, fail) => { const s = document.createElement('script'); s.src = '/trial.js'; s.onload = () => { S = window.TRIAL; done(); }; s.onerror = fail; document.head.append(s); });

  const rpc = async (name, body = {}, ms = WAIT_MS) => {
    const res = await fetch(`${url}/rest/v1/rpc/${name}`, { method: 'POST', headers: { apikey: key, 'Content-Type': 'application/json', ...(key.startsWith('eyJ') && { Authorization: `Bearer ${key}` }) }, body: JSON.stringify(body), signal: AbortSignal.timeout(ms) });
    // 우리 함수가 보낸 안내(PT 로 시작하는 코드)만 그대로 보여 준다
    if (!res.ok) { const why = await res.json().catch(() => ({})); throw Object.assign(new Error(`${name} ${res.status}`), { status: res.status, say: /^PT\d/.test(why.code) ? why.message : '' }); }
    return res.json();
  };

  // 띄어쓰기, 부호, 대소문자, 강세가 달라도 같은 이름으로 본다
  const tidy = (s) => { const flat = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC').toLowerCase(); return flat.replace(/[^\p{L}\p{N}]/gu, '') || flat; };
  const inSample = (s) => Object.keys(S.names).find((k) => tidy(k) === tidy(s));

  const same = (a, b) => tidy(a) === tidy(b);

  // 글자가 같은 것이 여럿일 때 어느 것인지: 종류(음악), 카페와 맛집은 지역도(맛집@seoul-jongno). 주소나 링크로 받은 값은 이 모양일 때만 쓴다
  const senseOf = (s = '') => { const [kind, town = ''] = s.split('@'); return Object.hasOwn(window.KINDS, kind) && /^[a-z0-9-]{0,40}$/.test(town) ? { kind, town, city: town.startsWith('gg-') ? town : town.split('-')[0] } : null; };
  // 찾기만 한다. 결과: { name, kind, week, spots, asked, question, slug(GenRank 질문 주소), line, sure, ais(추천한 AI), said_by(문장을 말한 AI), seen(나온 주), span(물어본 주 수), said_on(문장이 나온 주), last(어느 질문에서든 마지막으로 나온 주), aka(줄임말로 찾았을 때 원래 이름), city·place(카페와 맛집의 도시와 그 이름), checked(종류마다 확인한 질문 수와 주 수) }
  // 오래 쉰 DB 는 첫 찾기가 느려서 서버가 끊을 때가 있다. 그사이 읽어 둔 것이 남아 다시 물으면 빨라지므로 TRIES 번까지 묻는다
  const ask = async (name, sense, left = TRIES) => {
    const at = senseOf(sense);
    try { return await rpc('look', { p_name: name, p_kind: at?.kind ?? null, p_town: at?.city || null }); } catch (e) { if (e.status >= 500 && left > 1) return ask(name, sense, left - 1); throw e; }
  };
  const look = async (name, sense) => {
    if (live) { const d = await ask(name, sense); return d.spots && !d.line ? inOtherWords(d, sense) : d; }
    await trial; const hit = inSample(name);
    return hit ? { name: hit, week: S.week, span: S.span, sure: true, ...S.names[hit] } : null;
  };
  // 답에 없는 표기로 찾았을 때, 비슷하게 읽히는 이름이 있는지 본다(타이거 제이케이 → Tiger JK). 없으면 null, 못 물어봤으면 undefined
  const alike = async (name) => {
    const q = live && window.Sound?.ask(name); if (!q) return null;
    const list = await rpc('alike', { p_keys: q.keys, p_hangul: q.hangul, p_length: q.length }, EXTRA_MS).catch(() => undefined);
    return list && window.Sound.nearest(name, list);
  };
  // 추천은 됐는데 답에 다른 표기로만 적혀 있으면(Tiger JK 를 타이거 JK 로) 그 표기로 다시 찾아 AI 가 한 말을 가져온다. 추천한 AI 가 똑같을 때만 같은 이름으로 본다
  const inOtherWords = async (d, sense) => {
    const other = await alike(d.name), twin = other && await ask(other, sense).catch(() => null);
    return twin?.line && String(twin.ais) === String(d.ais) ? { ...twin, name: d.name } : d;
  };
  // 자랑하기: 고른 결과만 이름 그대로 올린다. 서버가 다시 찾아보고 적으므로 화면에서 꾸며 보낼 수 없다. 결과: { no, people }
  // 내릴 때 쓸 열쇠(pass)는 이 기기에만 둔다. 저장소를 못 쓰는 브라우저에서는 이 쪽을 닫을 때까지만 기억한다
  const KEEP = 'kko-up', FRESH_MS = 7 * 24 * 3600 * 1000;
  let ups = {}; const read = () => { try { const kept = localStorage.getItem(KEEP); const all = JSON.parse(kept); if (all && typeof all === 'object') ups = all; } catch { /* 못 읽으면 기억하던 것 */ } return ups; };
  // 다른 탭에서 올린 것을 덮어쓰지 않게 고치기 직전에 다시 읽는다
  const change = (work) => { work(read()); ups = Object.fromEntries(Object.entries(ups).filter(([, u]) => Date.now() - u?.at < FRESH_MS)); try { localStorage.setItem(KEEP, JSON.stringify(ups)); } catch { /* 못 쓰면 기억만 */ } };
  // 새 주가 와서 결과가 달라져도 올린 것은 7일 동안 그대로 보이므로 내릴 수 있어야 한다
  const upOf = (d) => { const u = read()[tidy(d.name)]; return u && !u.draft && Date.now() - u.at < FRESH_MS ? u : undefined; }; // draft: 보냈지만 답을 못 받은 것
  const sampleBrag = (d) => {
    const old = S.trend.find((x) => x.name === d.name), it = { name: d.name, spots: d.spots, people: (old?.people ?? 0) + 1, ago: 0 };
    S.trend = [it, ...S.trend.filter((x) => x !== old)].sort((a, b) => b.people - a.people); return { no: d.spots ? null : S.trend.length, people: it.people, pass: 'sample' };
  };
  // 열쇠는 여기서 먼저 만들어 적어 두고 보낸다. 올라갔는데 응답만 끊겨도, 다시 누르면 같은 열쇠라 내 것으로 이어진다
  const newPass = () => crypto.randomUUID?.() ?? [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('');
  const send = async (body, left = 2) => { try { return await rpc('brag', body); } catch (e) { if ((e.say && e.status < 500) || e.status === 429 || left < 2) throw e; return send(body, left - 1); } };
  const brag = async (d) => {
    const id = tidy(d.name); if (live && !read()[id]?.pass) change((all) => { all[id] = { pass: newPass(), at: Date.now(), draft: true }; });
    const got = live ? await send({ p_name: d.name, p_pass: ups[id].pass }) : sampleBrag(d);
    // 같은 접속 주소의 다른 기기가 먼저 올렸으면 열쇠가 비어 온다
    change((all) => { all[id] = { no: got.no, people: got.people, pass: got.pass, at: Date.now() }; }); return ups[id];
  };
  const unbrag = async (d) => {
    const u = read()[tidy(d.name)];
    if (live) { const gone = await rpc('unbrag', { p_name: d.name, p_pass: u?.pass ?? null }); if (!gone && !u?.pass) throw Object.assign(new Error('unbrag'), { say: '이 기기에서는 내릴 수 없어요. 7일 뒤에 저절로 사라져요' }); } else S.trend = S.trend.map((x) => (x.name === d.name ? { ...x, people: x.people - 1 } : x)).filter((x) => x.people);
    change((all) => { delete all[tidy(d.name)]; });
  };
  // 최근에 많이 올라온 순서. 결과: [{ name, spots, people, ago(초) }]
  const trend = async () => { if (live) return rpc('trend'); await trial; return S.trend.map((x) => ({ spots: S.names[x.name].spots, ...x })); };
  if (!live) { const p = document.createElement('p'); p.className = 'foot-sample'; p.textContent = `체험판이라 이름 ${Object.keys(PICKS).length}개만 찾을 수 있어요. 실시간 현황도 예시예요.`; document.querySelector('.site-foot, footer')?.append(p); }
  return { live, same, senseOf, look, alike, brag, unbrag, upOf, trend, known: Object.keys(PICKS), kindOf: (n) => PICKS[n] };
})();
