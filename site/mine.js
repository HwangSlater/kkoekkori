// 보관함: 저장한 이름을 늘어놓고, 새 주가 되면 다시 찾아본다
(() => {
  const { make, paint, thing } = window.Art, { weekText } = window.Cards, { Db, Mine } = window, { $, toast, button, count } = window.Shell;
  const GAP_MS = 400, AT_ONCE = 20; // 한꺼번에 너무 많이 묻지 않는다

  const news = (d) => {
    if (d.was === undefined || d.was === d.spots) return '';
    if (d.was === 0) return '지난번엔 안 들켰어요';
    return d.spots === 0 ? '다시 숨었어요' : `지난번엔 AI ${d.was}곳`;
  };
  const note = (d, i) => {
    const li = make('li', '', `tag${d.spots ? ' is-found' : ''}`); li.style.setProperty('--i', i);
    const art = make('span', '', 'tag-art'); paint(art, thing(d.kind || '비밀'));
    const row = make('div', '', 'tag-row'), see = make('a', '결과 보기', 'tag-see'), del = button('', 'tag-del', 'remove', 'trash');
    see.href = `index.html#${encodeURIComponent(d.name)}`; del.setAttribute('aria-label', `${d.name} 삭제`); del.addEventListener('click', () => drop(d.name)); row.append(see, del);
    li.append(art, make('span', d.name, 'tag-name'), make('span', d.week ? weekText(d.week) : '', 'tag-what'), make('span', d.spots ? `AI ${d.spots}곳에 들킴` : '안 들킴', 'tag-mark'));
    if (news(d)) li.append(make('span', news(d), 'tag-news'));
    li.append(row); return li;
  };
  const show = () => {
    const list = Mine.list(), safe = list.filter((d) => d.spots === 0).length;
    $('.basket').hidden = !list.length; $('.basket').replaceChildren(...list.map(note)); $('.notice').hidden = list.length > 0; $('.mine-note').hidden = !list.length;
    $('.mine-sum').textContent = list.length ? `저장한 이름 ${list.length}개 중 ${safe}개가 아직 안 들켰어요` : ''; count();
  };
  const drop = (name) => {
    const gone = Mine.remove(name); show();
    if (gone) toast(`‘${name}’ 삭제했어요`, () => { Mine.put(gone.item, gone.at); show(); }); else toast('삭제하지 못했어요');
  };

  // 하루에 한 번, 새로 모은 답에서 다시 찾는다
  const recheck = async () => {
    for (const d of Mine.stale().slice(0, AT_ONCE)) {
      try { const x = await Db.look(d.name, d.kind); if (x && x.sure !== false) Mine.change(d.name, x); } catch { toast('새 결과를 불러오지 못했어요. 지난 결과를 보여 드려요'); return; }
      await new Promise((r) => { setTimeout(r, GAP_MS); });
    }
    show();
  };
  show(); if (Db.live) recheck();
})();
