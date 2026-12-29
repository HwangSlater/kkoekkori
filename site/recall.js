// 지난번에 찾은 이름: 최근 이름 몇 개를 이 기기에만 적어 두었다가, 다시 오면 한 번 더 찾아보고 그사이 달라진 이름을 꾀꼬리가 알려 준다
window.Recall = (() => {
  const { Db } = window, { make, paint, icon } = window.Art, { page, $, toast } = window.Shell;
  const HOUR_MS = 3600 * 1000, KEEP = 'kko-last';
  const REST_MS = HOUR_MS / 2;        // 이만큼 지나 열면 다시 온 것으로 본다
  const CHECK_MS = 12 * HOUR_MS;      // 한 번 알아본 결과를 그대로 쓰는 동안
  const KEEP_MS = 30 * 24 * HOUR_MS;  // 이보다 오래된 이름은 지운다
  const LONGEST = 40, MOST = 5;       // 적는 칸과 같은 글자 수, 적어 두는 이름 수

  // 저장소를 못 쓰는 브라우저에서는 조용히 넘어간다. 없어도 찾기는 그대로 된다
  const write = (list) => { try { if (list.length) localStorage.setItem(KEEP, JSON.stringify(list.slice(0, MOST))); else localStorage.removeItem(KEEP); } catch { /* 못 적으면 알려 주지 않는다 */ } };
  const good = (it) => typeof it?.name === 'string' && it.name && it.name.length <= LONGEST && Number.isInteger(it.spots) && Date.now() - it.at < KEEP_MS;
  // 예전에는 이름 하나만 적어 두었다. 그 값도 읽는다
  const read = () => { let all = []; try { all = [JSON.parse(localStorage.getItem(KEEP))].flat(); } catch { /* 망가진 값은 없는 것으로 */ } const list = all.filter(good); if (list.length < all.length) write(list); return list; };

  const clear = () => { $('.recall')?.remove(); page.classList.remove('has-recall'); };
  const drop = (name) => write(read().filter((x) => !Db.same(x.name, name)));
  // 결과를 본 이름을 맨 앞에 적어 둔다. 직접 적은 이름(own)이 있으면 추천에서 눌러 본 이름은 적지 않는다. 받은 링크로 본 이름(own 이 null)은 적어 둔 적이 있을 때만 적는다. 적어 두었으면 true
  const keep = (d, own) => {
    clear(); const list = read(), old = list.find((x) => Db.same(x.name, d.name)); if (old) drop(d.name);
    if (d.notMine) return false; // 다른 뜻으로 나온 이름은 다시 찾아도 틀린 소식이 된다
    if (own === null && !old) return false;
    if (own || old || !list.some((x) => x.own)) write([{ name: d.name, spots: d.spots, own: Boolean(own || old?.own), at: Date.now() }, ...read()]);
    return read().some((x) => Db.same(x.name, d.name));
  };

  const news = (old, d) => {
    if (!d) return '다시 찾아볼까요?';
    if (d.spots > old.spots) return d.sure === false ? '비슷한 이름이 나왔어요' : old.spots ? `AI ${d.spots}곳으로 늘었어요!` : `AI ${d.spots}곳에 들켰어요!`;
    if (!d.spots) return old.spots ? '다시 꼭꼭 숨었어요' : '아직 안 들켰어요';
    return d.spots < old.spots ? `AI ${d.spots}곳으로 줄었어요` : `AI ${d.spots}곳 그대로예요`;
  };
  const bubble = (name, text) => {
    const box = make('div', '', 'recall'), go = make('button', '', 'recall-go'), no = make('button', '', 'recall-no'), x = make('i');
    go.type = 'button'; go.dataset.pick = name; go.append(make('span', `지난번에 찾은 ${name}`), ' ', make('b', text));
    no.type = 'button'; no.setAttribute('aria-label', '지난번에 찾은 이름 지우기'); paint(x, icon('close')); no.append(x);
    no.addEventListener('click', () => { drop(name); clear(); toast(`‘${name}’ 기록을 지웠어요`); $('h1').focus(); });
    box.append(go, no); return box;
  };

  // 달라진 이름이 있으면 그것을, 없으면 마지막에 찾은 이름을 알려 준다. 한 이름씩 차례로 물어보고, 하나를 못 받으면 멈춘다
  const greet = async () => {
    if (!$('[data-recall]')) return; // 말풍선은 첫 화면에만 있다
    const list = read(); if (!list.length || Date.now() - list[0].at < REST_MS) return;
    page.classList.add('has-recall'); // 휴대폰에서 말풍선 자리를 먼저 비워 둔다
    const seen = [];
    for (const it of list) {
      let d = it.check;
      if (!d || Date.now() - d.at > CHECK_MS) d = await Db.look(it.name).then((r) => r && { spots: r.spots, sure: r.sure, at: Date.now() }, () => null);
      if (!page.classList.contains('has-recall')) return; // 기다리는 사이에 다른 이름을 찾았다
      seen.push({ ...it, ...(d && { check: d }) }); if (!d || d.spots !== it.spots) break;
    }
    write([...seen, ...list.slice(seen.length)]);
    const moved = seen.find((x) => x.check && x.check.spots !== x.spots), one = moved ?? seen[0]; $('[data-recall]').replaceChildren(bubble(one.name, news(one, one.check)));
  };
  greet();
  return { keep, forget: () => write([]) };
})();
