// 내 취향. 찾은 이름은 이 기기의 브라우저에만 담는다
window.Mine = (() => {
  const KEY = 'kkoekkori.mine', MOST = 200;
  const read = () => { try { const x = JSON.parse(localStorage.getItem(KEY) ?? '[]'); return Array.isArray(x) ? x.filter((d) => typeof d?.name === 'string' && Number.isInteger(d.spots)) : []; } catch { return []; } };
  const write = (list) => { try { localStorage.setItem(KEY, JSON.stringify(list.slice(0, MOST))); return true; } catch { return false; } };
  const today = () => new Date().toLocaleDateString('sv');

  // 새로 찾은 것이 맨 앞에 온다. 전에 담은 이름이면 지난 결과를 was 에 남긴다
  const add = (d) => {
    const list = read(), old = list.find((x) => x.name === d.name);
    const was = old && old.week !== d.week ? old.spots : old?.was;
    return write([{ name: d.name, kind: d.kind ?? null, spots: d.spots, week: d.week, was, checked: today() }, ...list.filter((x) => x.name !== d.name)]);
  };
  const put = (item, at) => { const list = read(); list.splice(at, 0, item); return write(list); };
  const remove = (name) => { const list = read(), at = list.findIndex((x) => x.name === name), [item] = at < 0 ? [] : list.splice(at, 1); return write(list) && item ? { item, at } : null; };
  const change = (name, d) => write(read().map((x) => (x.name === name ? { ...x, was: x.week === d.week ? x.was : x.spots, spots: d.spots, week: d.week, checked: today() } : x)));
  return { list: read, get: (name) => read().find((x) => x.name === name), add, put, remove, change, stale: () => read().filter((x) => x.checked !== today()) };
})();
