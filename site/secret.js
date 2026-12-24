// 이름 감추기: 친구가 맞힐 이름을 링크에 담고 꺼내기, 글에서 이름 가리기
window.Secret = (() => {
  const MARK = 'q.', SPLIT = '\n', LONGEST = 40, TIP = 30; // 링크의 앞머리, 이름과 힌트의 글자 수
  const HIDE = '○', LATIN = /[A-Za-z]/, HANGUL = /[가-힣]/;
  const flat = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC');
  const lettersOf = (s) => [...flat(s)].filter((c) => /[\p{L}\p{N}]/u.test(c));

  // 주소만 보고 이름을 읽지 못하게 섞는다. 암호가 아니라서 마음먹고 풀면 알 수 있다. 같은 이름도 보낼 때마다 다르게 적힌다
  const stir = (bytes, salt) => { let x = salt + 1; return bytes.map((b) => { x = (x * 75 + 74) % 65537; return b ^ (x & 255); }); };
  const sum = (bytes) => bytes.reduce((a, b) => (a * 31 + b) % 251, 7);
  const seal = ({ name, tip = '', notMine = false, sense = '' }) => { // sense 는 글자가 같은 것이 여럿일 때 고른 종류와 지역(db.js 의 senseOf)
    const body = new TextEncoder().encode([notMine ? 1 : 0, name, tip.slice(0, TIP), sense].join(SPLIT)), [salt] = crypto.getRandomValues(new Uint8Array(1));
    return MARK + btoa(String.fromCharCode(salt, sum(body), ...stir(body, salt))).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
  };
  // 잘렸거나 고친 링크면 null
  const open = (text) => {
    if (!text.startsWith(MARK)) return null;
    try {
      const [salt, check, ...rest] = Uint8Array.from(atob(text.slice(MARK.length).replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0)), body = stir(Uint8Array.from(rest), salt);
      if (sum(body) !== check) return null;
      const [mine, name = '', tip = '', sense = ''] = new TextDecoder('utf-8', { fatal: true }).decode(body).split(SPLIT).map((s) => s.replace(/\p{C}/gu, '').trim());
      return lettersOf(name).length && name.length <= LONGEST ? { name, tip: tip.slice(0, TIP), notMine: mine === '1', sense: window.Db.senseOf(sense) ? sense : '' } : null;
    } catch { return null; }
  };

  // 소리 나는 대로 다른 글자로 적은 같은 이름도 가린다(해리 포터와 Harry Potter). 이어진 낱말을 하나부터 넷까지 읽어 견준다
  const NEAR = 0.3, MOST = 4;
  const hush = (names, text) => names.reduce((all, name) => {
    const { Sound } = window; if (!Sound) return all;
    const ko = HANGUL.test(name), words = [...all.matchAll(ko ? /[A-Za-z][A-Za-z'’.-]*/g : /[가-힣]+/g)], far = (run) => (/[,.()]/.test(run) ? 1 : ko ? Sound.apart(name, run) : Sound.apart(run, name));
    for (let i = 0; i < words.length; i++) {
      const from = words[i].index, runs = words.slice(i, i + MOST).map((w) => { const to = w.index + w[0].length; return { to, far: far(all.slice(from, to)) }; }), best = runs.reduce((x, y) => (y.far < x.far ? y : x));
      if (best.far <= NEAR) return hush([name], `${all.slice(0, from)}${HIDE.repeat(lettersOf(name).length)}${all.slice(best.to)}`);
    }
    return all;
  }, text);

  // 글 속의 이름을 띄어쓰기나 부호가 끼어 있어도 찾아 가린다. 이름 곁의 괄호에 다른 글자로 적힌 같은 이름(노션(Notion))도 지운다
  const mask = (names, text) => {
    const list = names.map(lettersOf).filter((n) => n.length).sort((a, b) => b.length - a.length), other = HANGUL.test(names[0]) ? LATIN : HANGUL;
    const spoken = list.reduce((s, n) => s.replace(new RegExp(n.join('[^\\p{L}\\p{N}]{0,3}'), 'giu'), HIDE.repeat(n.length)), flat(text));
    return hush(names, spoken)
      .replace(/(○+)\s?\(○+\)/g, '$1').replace(/([『「《〈(])\s+(?=○)/g, '$1')
      .replace(/(○+['"’”*]*)\s*\(([^()]{1,40})\)/g, (all, hid, inside) => (other.test(inside) || inside.includes(HIDE) ? hid : all))
      .replace(/[A-Za-z0-9][A-Za-z0-9 .:'’&-]{0,40}\((○+)\)/g, '$1')
      .replace(other === HANGUL ? /[가-힣0-9]+\s?\((○+)\)/g : /$^/, '$1'); // 방탄소년단(BTS)
  };
  return { seal, open, mask, lettersOf, HIDE, TIP };
})();
