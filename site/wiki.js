// 위키백과에 같은 이름의 문서가 있는지 본다. 단추를 누른 사람의 브라우저에서 바로 물어본다. 우리 서버는 거치지 않는다
window.Wiki = (() => {
  const API = 'https://ko.wikipedia.org/w/api.php', PAGE = 'https://ko.wikipedia.org/wiki/'; // lint:allow url 위키백과의 공개 API 와 문서 주소
  const WAIT_MS = 8000, MOST = 10, { Db } = window;
  const get = async (ask) => {
    const res = await fetch(`${API}?${new URLSearchParams({ format: 'json', formatversion: 2, origin: '*', ...ask })}`, { signal: AbortSignal.timeout(WAIT_MS), referrerPolicy: 'no-referrer', credentials: 'omit' });
    if (!res.ok) throw new Error(`wiki ${res.status}`); return res.json();
  };
  const bare = (title) => title.replace(/ \([^)]*\)$/, ''); // 벌새 (영화) → 벌새
  // 결과: { found: [{ title, about(한 줄 설명), fits(찾는 종류의 문서인지), url }], year(문서가 하나뿐일 때 처음 올라온 해) } 또는 null
  // like 는 그 종류의 문서에 흔히 적히는 말. 같은 이름이 여럿이면 맞을 만한 것을 앞에 둔다
  const find = async (name, like) => {
    const { query: q = {} } = await get({ action: 'query', generator: 'prefixsearch', gpssearch: name, gpslimit: MOST, redirects: 1, prop: 'description|pageprops', ppprop: 'disambiguation' });
    const moved = (q.redirects ?? []).filter((r) => Db.same(bare(r.from), name)).map((r) => r.to);
    const same = (q.pages ?? []).filter((p) => !p.missing && (Db.same(bare(p.title), name) || moved.includes(p.title))), real = same.filter((p) => !p.pageprops);
    const fit = (p) => (like && like.test(`${p.title} ${p.description ?? ''}`) ? 0 : 1), pages = (real.length ? real : same).sort((a, b) => fit(a) - fit(b) || a.index - b.index);
    if (!pages.length) return null;
    const found = pages.map((p) => ({ title: p.title, about: p.description ?? '', fits: !fit(p), url: PAGE + encodeURIComponent(p.title.replaceAll(' ', '_')) }));
    if (found.length > 1) return { found };
    const first = await get({ action: 'query', pageids: pages[0].pageid, prop: 'revisions', rvdir: 'newer', rvlimit: 1, rvprop: 'timestamp' });
    return { found, year: Number(first.query.pages[0].revisions?.[0]?.timestamp.slice(0, 4)) || null };
  };
  return { find };
})();
