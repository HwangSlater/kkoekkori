// 이름 찾기와 다른 사람들 소식. Supabase 주소가 있으면 거기서, 없으면 체험판 자료(data.js)에서 가져온다
window.Db = (() => {
  const { url, key } = window.KKO_DB, S = window.SAMPLE;
  const live = Boolean(url && key), WAIT_MS = 8000;

  const rpc = async (name, body = {}) => {
    const res = await fetch(`${url}/rest/v1/rpc/${name}`, { method: 'POST', headers: { apikey: key, 'Content-Type': 'application/json', ...(key.startsWith('eyJ') && { Authorization: `Bearer ${key}` }) }, body: JSON.stringify(body), signal: AbortSignal.timeout(WAIT_MS) });
    if (!res.ok) throw Object.assign(new Error(`${name} ${res.status}`), { status: res.status });
    return res.json();
  };

  const tidy = (s) => s.normalize('NFC').replace(/[\s·,.'"“”‘’『』「」<>〈〉《》()]/g, '').toLowerCase();
  const inSample = (s) => Object.keys(S.names).find((k) => tidy(k) === tidy(s));

  const same = (a, b) => tidy(a) === tidy(b);

  // 찾기만 한다. 결과: { name, kind, week, spots, asked, question, line, sure }
  const look = async (name, kind) => {
    if (live) return rpc('look', { p_name: name, p_kind: kind || null });
    const hit = inSample(name);
    return hit ? { name: hit, week: S.week, sure: true, ...S.names[hit] } : null;
  };
  // 자랑하기: 고른 결과만 이름 그대로 올린다. 서버가 다시 찾아보고 적으므로 화면에서 꾸며 보낼 수 없다. 결과: { no, people }
  // 내릴 때 쓸 열쇠(pass)는 이 기기에만 둔다. 저장소를 못 쓰는 브라우저에서는 이 쪽을 닫을 때까지만 기억한다
  const KEEP = 'kko-up', FRESH_MS = 7 * 24 * 3600 * 1000;
  let ups = {}; try { ups = JSON.parse(localStorage.getItem(KEEP)) ?? {}; } catch { /* 못 읽으면 빈 채로 */ }
  const save = () => { ups = Object.fromEntries(Object.entries(ups).filter(([, u]) => Date.now() - u.at < FRESH_MS)); try { localStorage.setItem(KEEP, JSON.stringify(ups)); } catch { /* 못 쓰면 기억만 */ } };
  const upOf = (d) => { const u = ups[tidy(d.name)]; return u && u.week === d.week && u.spots === d.spots && Date.now() - u.at < FRESH_MS ? u : undefined; };
  const sampleBrag = (d) => {
    const old = S.trend.find((x) => x.name === d.name), it = { name: d.name, spots: d.spots, people: (old?.people ?? 0) + 1, ago: 0 };
    S.trend = [it, ...S.trend.filter((x) => x !== old)].sort((a, b) => b.people - a.people); return { no: d.spots ? null : S.trend.filter((x) => !x.spots).length, people: it.people };
  };
  const brag = async (d) => {
    const got = live ? await rpc('brag', { p_name: d.name, p_not_mine: Boolean(d.notMine) }) : sampleBrag(d);
    ups[tidy(d.name)] = { ...got, week: d.week, spots: d.spots, at: Date.now() }; save(); return ups[tidy(d.name)];
  };
  const unbrag = async (d) => {
    const u = ups[tidy(d.name)];
    if (live) await rpc('unbrag', { p_name: d.name, p_pass: u?.pass ?? null }); else S.trend = S.trend.map((x) => (x.name === d.name ? { ...x, people: x.people - 1 } : x)).filter((x) => x.people);
    delete ups[tidy(d.name)]; save();
  };
  // 최근에 많이 올라온 순서. 결과: [{ name, spots, people, ago(초) }]
  const trend = async () => (live ? rpc('trend') : [...S.trend]);
  if (!live) { const p = document.createElement('p'); p.className = 'foot-sample'; p.textContent = `지금은 체험판이라 이름 ${Object.keys(S.names).length}개만 찾을 수 있어요. 다른 사람들의 결과도 예시예요.`; document.querySelector('.site-foot, footer')?.append(p); }
  return { live, same, look, brag, unbrag, upOf, trend, known: Object.keys(S.names), kindOf: (n) => S.names[n]?.kind };
})();
