// 드라마 스무 편 장면: AI 추천에 안 나온 드라마는 수풀 속의 TV, 나온 드라마는 언덕 위에서 이름이 켜진 TV. 첫 문제의 정답과 첫 화면 아래 구역이 함께 쓴다
window.Hunt = (() => {
  const { make, paint, fill } = window.Art;
  const WIDTH = 1040, BUMP = 84, STEP = 13; // 수풀 띠의 폭, 봉우리의 가장 작은 폭과 달라지는 폭
  // 뒤에서 앞으로 세 줄. y 는 TV 의 높이, w 는 TV 의 폭, hedge 는 그 앞을 가리는 수풀의 높이
  const ROWS = [{ y: 20, w: 54, hedge: 38, edge: 12, tone: 'back' }, { y: 80, w: 70, hedge: 108, edge: 18, tone: 'mid', flowers: [[372, 70], [668, 64]] }, { y: 146, w: 86, hedge: 182, edge: 21, tone: 'near', flowers: [[402, 40], [486, 48], [640, 38], [280, 44], [772, 46]] }];
  const TONES = 5, TILT = [-6, 4, -3, 5, -5, 3], DROP = [6, -4, 4, -5, 7, 0], PETALS = [0, 72, 144, 216, 288];

  // 화면이 넓은 TV. 흰 화면 위에 이름을 얹는다
  const SCREEN = '<svg class="thing" viewBox="0 -14 132 130"><path class="t-ln t-gray2" stroke-width="4" d="M62 24L44 0M70 24L92 -4"/><circle class="t-berry" cx="43" cy="-2" r="5.500"/><circle class="t-berry" cx="93" cy="-6" r="5.500"/><circle class="t-h" cx="41.500" cy="-4" r="1.800"/><circle class="t-h" cx="91.500" cy="-8" r="1.800"/><path class="t-wood" d="M24 98H38L32 114H23ZM94 98H108L109 114H100Z"/><path class="t-d" d="M50 26Q50 17 66 17T82 26Z"/><rect class="t-m" x="4" y="24" width="124" height="80" rx="17"/><rect class="t-l" x="9" y="30" width="99" height="68" rx="15"/><rect class="t-p" x="12" y="33" width="93" height="62" rx="13"/><circle class="t-gold" cx="118" cy="46" r="6"/><path class="t-ln t-ink" stroke-width="2.400" d="M118 46V41.500"/><circle class="t-p" cx="118" cy="63" r="4.200"/><path class="t-ln t-d" stroke-width="2.600" d="M114 77H122M114 83H122M114 89H122"/><path class="t-s" d="M4 84V87A17 17 0 0 0 21 104H111A17 17 0 0 0 128 87V84Q126 98 111 98H21Q6 98 4 84Z"/></svg>';
  const flower = ([x, y], i) => `<g class="hunt-flower${i % 2 ? ' two' : ''}" transform="translate(${x} ${y})">${PETALS.map((a) => `<circle cy="-5" r="4" transform="rotate(${a})"/>`).join('')}<circle class="fruit" r="3"/></g>`;
  // 둥근 봉우리를 이어 붙인 수풀 띠. 폭을 늘이지 않고 넓은 화면에서는 더 많이 보인다
  const hedge = ({ hedge: y, tone, flowers = [] }, seed) => {
    const bumps = []; for (let x = -30, i = 0; x < WIDTH + 30; i += 1) { const w = BUMP + ((i * 41 + seed * 17) % TONES) * STEP; bumps.push([Math.round(x + w / 2), Math.round(w * 0.62), 40 - ((i * 29 + seed * 7) % 4) * 7]); x += w * 0.84; }
    const tops = bumps.map(([x, r, up]) => `<ellipse cx="${x}" cy="${Math.round(up + r * 0.62)}" rx="${r}" ry="${Math.round(r * 0.8)}"/>`).join(''), leaves = bumps.map(([x, r, up], i) => `<path class="crown-line" d="M${Math.round(x - r * 0.35)} ${up + 6 + (i % 3) * 5}q6 6 12 1M${Math.round(x + r * 0.18)} ${up + 24 - (i % 2) * 8}q6 6 12 1"/>`).join('');
    const box = make('i', '', `hunt-hedge is-${tone}`); box.style.setProperty('--y', `${y}px`); paint(box, `<svg viewBox="0 0 ${WIDTH} 190"><g class="leafage">${tops}<rect y="66" width="${WIDTH}" height="124"/></g>${leaves}${flowers.map(flower).join('')}</svg>`); return box;
  };
  const tv = (i, row, x, from) => { const t = make('i', '', `hunt-tv tone-${(from + i) % TONES}`); t.dataset.thing = '방송'; Object.entries({ x: `${x.toFixed(1)}%`, y: `${row.y + DROP[(from + i) % DROP.length]}px`, w: `${row.w}px`, r: `${TILT[(from + i) % TILT.length]}deg`, n: from + i }).forEach(([k, v]) => t.style.setProperty(`--${k}`, v)); return t; };

  /** seen: 추천에 나온 드라마 이름들, hidden: 안 나온 드라마의 수 */
  const scene = (seen, hidden) => {
    const box = make('div', '', 'hunt'), wood = make('div', '', 'hunt-wood'), lawn = make('div', '', 'hunt-lawn'), list = make('ul'), near = Math.round(hidden / 4), mid = Math.round(hidden / 3), many = [hidden - near - mid, mid, near]; let from = 0;
    wood.setAttribute('aria-hidden', 'true'); wood.append(make('i', '', 'hunt-sun'));
    ROWS.forEach((row, r) => { const n = many[r], gap = (100 - row.edge * 2) / Math.max(n - 1, 1); wood.append(...Array.from({ length: n }, (_, i) => tv(i, row, row.edge + gap * i, from)), hedge(row, r + 1)); from += n; });
    list.append(...seen.map((name, i) => { const li = make('li', '', `tone-${i % TONES}`), art = make('i'); li.style.setProperty('--n', i); paint(art, SCREEN); li.append(art, make('b', name)); return li; }));
    lawn.append(make('p', `한 번도 안 나온 ${hidden}편`, 'hunt-sign'), make('p', `AI가 추천한 ${seen.length}편`, 'hunt-name'), list); box.append(wood, lawn); fill(box); return box;
  };
  return { scene };
})();
