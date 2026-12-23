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

  // 찾기만 한다. 결과: { name, kind, week, spots, asked, question, line, sure }
  const look = async (name, kind) => {
    if (live) return rpc('look', { p_name: name, p_kind: kind || null });
    const hit = inSample(name);
    return hit ? { name: hit, week: S.week, sure: true, ...S.names[hit] } : null;
  };
  // 결과를 남긴다. 서버가 다시 찾아보고 적으므로 화면에서 꾸며 보낼 수 없다. 결과: { no, same }
  const keep = async (name, kind, notMine = false) => (live ? rpc('keep', { p_name: name, p_kind: kind || null, p_not_mine: notMine }) : {});
  const feed = async () => {
    if (live) return rpc('feed');
    return { items: [...S.feed], total: S.feed.length, safe: S.feed.filter((x) => x.spots === 0).length };
  };
  if (!live) { const p = document.createElement('p'); p.className = 'foot-sample'; p.textContent = `지금은 체험판이라 이름 ${Object.keys(S.names).length}개만 찾을 수 있어요. 다른 사람들의 결과도 예시예요.`; document.querySelector('.site-foot, footer')?.append(p); }
  return { live, look, keep, feed, known: Object.keys(S.names), kindOf: (n) => S.names[n]?.kind };
})();
