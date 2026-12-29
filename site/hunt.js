// 드라마 스무 편 장면: AI 추천에 안 나온 드라마는 수풀 속의 TV, 나온 드라마는 언덕 위에서 이름이 켜진 TV. 첫 문제의 정답과 첫 화면 아래 구역이 함께 쓴다
window.Hunt = (() => {
  const { make, paint, fill, add } = window.Art;
  const WIDTH = 1040, BUMP = 84, STEP = 13; // 수풀 띠의 폭, 봉우리의 가장 작은 폭과 달라지는 폭
  // 뒤에서 앞으로 세 줄. y 는 TV 의 높이, w 는 TV 의 폭, hedge 는 그 앞을 가리는 수풀의 높이
  const ROWS = [{ y: 20, w: 54, hedge: 38, edge: 12, tone: 'back' }, { y: 80, w: 70, hedge: 108, edge: 18, tone: 'mid', flowers: [[372, 70], [668, 64]] }, { y: 146, w: 86, hedge: 182, edge: 21, tone: 'near', flowers: [[402, 40], [486, 48], [640, 38], [280, 44], [772, 46]] }];
  const TONES = 5, TILT = [-6, 4, -3, 5, -5, 3], DROP = [6, -4, 4, -5, 7, 0], PETALS = [0, 72, 144, 216, 288];

  // 화면이 넓은 TV. 흰 화면 위에 이름을 얹는다
  add(({ ears, p, soft, body, feet }) => ({ 켜진방송: (v) => `${ears(v)}${feet(34, 86, 108)}${body(60, 64, 60, 45, 't-m', 0.84)}${p('t-l', soft(60, 62, 53, 37, 0.86))}${p('t-p', soft(60, 62, 49.5, 33.5, 0.86))}` }));
  const flower = ([x, y], i) => `<g class="hunt-flower${i % 2 ? ' two' : ''}" transform="translate(${x} ${y})">${PETALS.map((a) => `<circle cy="-5" r="4" transform="rotate(${a})"/>`).join('')}<circle class="fruit" r="3"/></g>`;
  // 둥근 봉우리를 이어 붙인 수풀 띠. 폭을 늘이지 않고 넓은 화면에서는 더 많이 보인다
  const hedge = ({ hedge: y, tone, flowers = [] }, seed) => {
    const bumps = []; for (let x = -30, i = 0; x < WIDTH + 30; i += 1) { const w = BUMP + ((i * 41 + seed * 17) % TONES) * STEP; bumps.push([Math.round(x + w / 2), Math.round(w * 0.62), 40 - ((i * 29 + seed * 7) % 4) * 7]); x += w * 0.84; }
    const tops = bumps.map(([x, r, up]) => `<ellipse cx="${x}" cy="${Math.round(up + r * 0.62)}" rx="${r}" ry="${Math.round(r * 0.8)}"/>`).join(''), leaves = bumps.map(([x, r, up], i) => `<path class="crown-line" d="M${Math.round(x - r * 0.35)} ${up + 6 + (i % 3) * 5}q6 6 12 1M${Math.round(x + r * 0.18)} ${up + 24 - (i % 2) * 8}q6 6 12 1"/>`).join('');
    const box = make('i', '', `hunt-hedge is-${tone}`); box.style.setProperty('--y', `${y}px`); paint(box, `<svg viewBox="0 0 ${WIDTH} 190"><g class="leafage">${tops}<rect y="66" width="${WIDTH}" height="124"/></g>${leaves}${flowers.map(flower).join('')}</svg>`); return box;
  };
  const tv = (i, row, x, from) => { const t = make('i', '', `hunt-tv is-${row.tone} tone-${(from + i) % TONES}`); t.dataset.thing = '방송'; t.dataset.look = from + i; Object.entries({ x: `${x.toFixed(1)}%`, y: `${row.y + DROP[(from + i) % DROP.length]}px`, w: `${row.w}px`, r: `${TILT[(from + i) % TILT.length]}deg`, n: from + i }).forEach(([k, v]) => t.style.setProperty(`--${k}`, v)); return t; };

  /** seen: 추천에 나온 드라마 이름들, hidden: 안 나온 드라마의 [이름, 시청률]. 수풀 속 TV 를 누르면 튀어나와 제목을 말한다(life.js 의 act) */
  const scene = (seen, hidden) => {
    const box = make('div', '', 'hunt'), wood = make('div', '', 'hunt-wood'), lawn = make('div', '', 'hunt-lawn'), list = make('ul'), all = hidden.length, near = Math.round(all / 4), mid = Math.round(all / 3), many = [all - near - mid, mid, near]; let from = 0;
    wood.setAttribute('aria-hidden', 'true'); wood.append(make('i', '', 'hunt-sun'));
    ROWS.forEach((row, r) => { const n = many[r], gap = (100 - row.edge * 2) / Math.max(n - 1, 1); wood.append(...Array.from({ length: n }, (_, i) => { const t = tv(i, row, row.edge + gap * i, from), [name, rate] = hidden[from + i]; t.dataset.say = `${name} ${rate}%`; t.classList.toggle('at-left', !i); t.classList.toggle('at-right', i === n - 1); return t; }), hedge(row, r + 1)); from += n; });
    list.append(...seen.map((name, i) => { const li = make('li', '', `tone-${i % TONES}`), art = make('i'); li.style.setProperty('--n', i); art.dataset.thing = '켜진방송'; art.dataset.look = i; li.append(art, make('b', name)); return li; }));
    lawn.append(make('p', `한 번도 안 나온 ${all}편`, 'hunt-sign'), make('p', `AI가 추천한 ${seen.length}편`, 'hunt-name'), list); box.append(wood, lawn); fill(box); wood.querySelectorAll('.hunt-tv').forEach((t) => t.append(make('span', '', 'say'))); return box; // 말풍선은 그림을 채운 뒤에 단다(그림이 안쪽을 새로 쓴다)
  };
  return { scene };
})();
