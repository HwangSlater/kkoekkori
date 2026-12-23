// 캐릭터: 숨은 꾀꼬리와, 탐정 옷을 입고 찾는 친구 여섯. 색은 friends.css 에 있다
window.Cast = (() => {
  // ── 얼굴에 함께 쓰는 것 ──
  const eye = (x, y, k = 1) => `<g class="eye"><ellipse class="ink" cx="${x}" cy="${y}" rx="${6.6 * k}" ry="${7.8 * k}"/><circle class="glint" cx="${x - 2.1 * k}" cy="${y - 2.9 * k}" r="${2.5 * k}"/><circle class="glint" cx="${x + 2.3 * k}" cy="${y + 3 * k}" r="${1.2 * k}"/></g>`;
  const joy = (x, y) => `<path class="line" d="M${x - 7.5} ${y + 3}Q${x} ${y - 8} ${x + 7.5} ${y + 3}"/>`;
  const tight = (l, r, y) => `<path class="tight" d="M${l - 7} ${y - 7}L${l + 6} ${y}L${l - 7} ${y + 7}M${r + 7} ${y - 7}L${r - 6} ${y}L${r + 7} ${y + 7}"/>`;
  const cheek = (x, y, k = 1) => `<g class="blush"><ellipse class="cheeks" cx="${x}" cy="${y}" rx="${9 * k}" ry="${5.6 * k}"/><path class="blush-line" d="M${x - 3.4} ${y + 1.8}l1.6 -3.6M${x + 1.2} ${y + 1.8}l1.6 -3.6"/></g>`;
  const omega = (x, y) => `<path class="line" d="M${x - 8} ${y}Q${x - 4} ${y + 5.5} ${x} ${y}Q${x + 4} ${y + 5.5} ${x + 8} ${y}"/>`;
  const sweat = (x, y) => `<path class="sweat" d="M${x} ${y}C${x + 8} ${y + 11} ${x + 9} ${y + 20} ${x} ${y + 21}C${x - 9} ${y + 20} ${x - 8} ${y + 11} ${x} ${y}Z"/>`;
  const nose = (y, k = 1) => `<path class="ink" d="M${80 - 7.5 * k} ${y - 2 * k}Q80 ${y - 6.5 * k} ${80 + 7.5 * k} ${y - 2 * k}Q${80 + 6 * k} ${y + 4.5 * k} 80 ${y + 5 * k}Q${80 - 6 * k} ${y + 4.5 * k} ${80 - 7.5 * k} ${y - 2 * k}Z"/><ellipse class="glint" cx="${80 - 2.4 * k}" cy="${y - 2.2 * k}" rx="${2 * k}" ry="${1.1 * k}"/>`;
  const ears = (x, y, r, k = 0.56) => `<g class="ear el"><circle class="fur" cx="${x}" cy="${y}" r="${r}"/><circle class="in" cx="${x + 1}" cy="${y + 1}" r="${r * k}"/></g><g class="ear er"><circle class="fur" cx="${160 - x}" cy="${y}" r="${r}"/><circle class="in" cx="${159 - x}" cy="${y + 1}" r="${r * k}"/></g>`;
  // 솜털: 타원을 따라 작은 반달이 이어지는 테두리
  const fluff = (cx, cy, rx, ry, n, turn = 0) => {
    const p = Array.from({ length: n }, (_, i) => { const a = (2 * Math.PI * i) / n + turn; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; });
    return `M${p[0].map((v) => v.toFixed(1)).join(' ')}${p.map((q, i) => { const e = p[(i + 1) % n], r = (Math.hypot(e[0] - q[0], e[1] - q[1]) * 0.58).toFixed(1); return `A${r} ${r} 0 0 1 ${e[0].toFixed(1)} ${e[1].toFixed(1)}`; }).join('')}Z`;
  };

  // ── 탐정 옷. 본은 함께 쓰고, 천의 색(--cloth)과 곁들임 색(--trim)은 친구마다 다르다 ──
  const bow = (x, y, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})"><path class="trim" d="M0 0L-16 -9Q-20 0 -16 9ZM0 0L16 -9Q20 0 16 9Z"/><circle class="trim-deep" r="4.8"/></g>`;
  const HATS = {
    // 앞뒤로 챙이 있고 귀덮개를 위로 묶은 사냥 모자
    deerstalker: `<path class="cloth" d="M39 53C35 20 55 3 80 3C105 3 125 20 121 53Q80 40 39 53Z"/><path class="weave" d="M80 4V42M61 8Q53 26 56 46M99 8Q107 26 104 46M45 25Q80 12 115 25M40 40Q80 26 120 40"/>
      <path class="cloth-deep" d="M42 54C27 48 29 17 52 8C56 7 57 10 56 14C53 26 55 37 59 45Q53 57 42 54Z"/><path class="cloth-deep" d="M118 54C133 48 131 17 108 8C104 7 103 10 104 14C107 26 105 37 101 45Q107 57 118 54Z"/><path class="stitch" d="M43 47C35 38 39 23 49 15M117 47C125 38 121 23 111 15"/>${bow(80, 4, 0.78)}
      <path class="bill" d="M45 51Q80 34 115 51C123 56 122 67 112 66Q80 53 48 66C38 67 37 56 45 51Z"/><path class="stitch" d="M48 60Q80 47 112 60"/>`,
    // 가운데가 눌린 중절모
    fedora: '<path class="cloth" d="M45 52C43 27 49 7 64 6Q73 6 80 12Q87 6 96 6C111 7 117 27 115 52Q80 60 45 52Z"/><path class="stitch" d="M80 13Q77 22 80 31"/><path class="trim" d="M44.600 39Q80 49 115.400 39L115 52Q80 60 45 52Z"/><path class="cloth-deep" d="M17 53C28 41 43 46 45 51Q80 59 115 51C117 46 132 41 143 53C139 64 109 68 80 68C51 68 21 64 17 53Z"/><path class="stitch" d="M27 56Q80 70 133 56"/>',
    // 여덟 조각 천을 이어 붙인 빵모자
    newsboy: '<path class="cloth" d="M29 51C20 26 46 4 80 4C114 4 140 26 131 51Q126 57 118 53Q80 41 42 53Q34 57 29 51Z"/><path class="weave" d="M80 5Q55 22 49 50M80 5Q105 22 111 50M80 5V43M36 28Q80 10 124 28"/><circle class="cloth-deep" cx="80" cy="5" r="5"/><path class="bill" d="M42 51Q80 35 118 51C126 56 125 67 115 66Q80 53 45 66C35 67 34 56 42 51Z"/><path class="stitch" d="M46 60Q80 47 114 60"/>',
    // 둥글고 단단한 중산모
    bowler: '<path class="cloth" d="M45 50C41 18 58 3 80 3C102 3 119 18 115 50Q80 59 45 50Z"/><ellipse class="gloss" cx="63" cy="19" rx="9" ry="4.500" transform="rotate(-38 63 19)"/><path class="trim" d="M44.300 39Q80 48 115.700 39L115 51Q80 60 45 51Z"/><path class="cloth-deep" d="M26 48C30 41 41 45 45 50Q80 59 115 50C119 45 130 41 134 48C138 61 109 66 80 66C51 66 22 61 26 48Z"/>',
  };
  const hat = (kind, y, k, turn = 0) => `<g class="hat"><g transform="translate(80 ${y}) rotate(${turn}) scale(${k}) translate(-80 -52)">${HATS[kind]}</g></g>`;
  const COATS = {
    // 깃을 세우고 허리띠를 맨 트렌치코트
    trench: `<path class="cloth" d="M59 111C48 121 41 140 39 160Q39 166 46 168Q80 176 114 168Q121 166 121 160C119 140 112 121 101 111Z"/><path class="stitch" d="M80 146V172M50 164L63 166.500M110 164L97 166.500"/>
      <path class="shirt" d="M63 113H97L80 144Z"/><path class="trim" d="M80 122L73.500 127L77 131L74.500 144L80 151L85.500 144L83 131L86.500 127Z"/>
      <path class="cloth-deep" d="M61 111L80 147L70 141L63 143L52 121ZM99 111L80 147L90 141L97 143L108 121Z"/><path class="cloth-deep" d="M41 150Q80 159 119 150L120 158Q80 167 40 158Z"/><rect class="buckle" x="73" y="152.500" width="14" height="10" rx="2.500"/>`,
    // 어깨를 덮는 망토가 달린 외투
    cape: `<path class="cloth" d="M57 128C47 140 42 152 41 163Q80 177 119 163C118 152 113 140 103 128Z"/><path class="stitch" d="M80 148V170"/><circle class="button" cx="75" cy="161" r="2.300"/>
      <path class="cloth" d="M58 110C37 117 25 136 24 151Q24 157 31 157Q57 159 80 150Q103 159 129 157Q136 157 136 151C135 136 123 117 102 110Q80 122 58 110Z"/><path class="weave" d="M41 122Q34 138 35 157M58 120Q51 137 54 157M119 122Q126 138 125 157M102 120Q109 137 106 157M29 137Q56 146 80 137Q104 146 131 137"/><path class="stitch" d="M28 151.500Q57 154 80 145Q103 154 132 151.500M80 124V145"/>
      <path class="cloth-deep" d="M59 110Q80 126 101 110L106 121Q93 131 80 124Q67 131 54 121Z"/>${bow(80, 132, 0.92)}`,
  };

  // ── 몸틀. 머리가 크고 몸이 작은 비율을 여섯이 함께 쓴다 ──
  const HEAD = 'M80 26C113 26 137 49 138 79C139 106 116 123 80 123C44 123 21 106 22 79C23 49 47 26 80 26Z';
  const BODY = 'M80 106C101 106 113 125 113 146C113 164 100 173 80 173C60 173 47 164 47 146C47 125 59 106 80 106Z';

  // ── 친구마다 다른 곳. ex·ey 눈, ck 볼, paws 손의 자리 ──
  const PARTS = {
    puppy: {
      head: fluff(80, 78, 55, 47, 17, 0.1), ex: [59, 101], ey: 85, ck: [44, 116, 102], paws: [56, 104, 153], coat: 'cape',
      back: `<path class="fur-deep" d="${fluff(132, 150, 12, 13, 8)}"/>`,
      face: `${nose(95, 1.05)}<path class="line" d="M80 99V102"/>${omega(80, 102)}<path class="tongue" d="M75 106Q80 108.400 85 106V111Q85 116 80 116Q75 116 75 111Z"/>`,
      top: `<g class="flop fl-l"><path class="ear-soft" d="${fluff(24, 88, 14, 29, 11, 0.2)}"/></g><g class="flop fl-r"><path class="ear-soft" d="${fluff(136, 88, 14, 29, 11, 0.2)}"/></g>${hat('deerstalker', 53, 1.02)}`,
    },
    cat: {
      ey: 84, coat: 'trench',
      back: '<g class="tail-swing"><path class="tail" d="M108 160Q146 160 139 128Q135 112 146 106"/><path class="tail tip" d="M138 120Q136 111 146 106"/></g><g class="ear el"><path class="fur" d="M29 68L20 18Q19 6 30 10L66 34Z"/><path class="in" d="M29 46L27 23Q27 18 32 20L50 33Z"/></g><g class="ear er"><path class="fur" d="M131 68L140 18Q141 6 130 10L94 34Z"/><path class="in" d="M131 46L133 23Q133 18 128 20L110 33Z"/></g>',
      face: `<path class="stripe" d="M25 80L35 82M26 91L35 91M135 80L125 82M134 91L125 91"/><path class="nose-pink" d="M76 90.500Q80 88.500 84 90.500Q83 94.500 80 94.500Q77 94.500 76 90.500Z"/>${omega(80, 95.5)}<path class="line thin" d="M31 100L16 97M32 106L18 109M129 100L144 97M128 106L142 109"/>`,
      top: hat('fedora', 51, 0.86, -5),
    },
    capybara: {
      head: 'M80 32C104 32 122 39 128 58C134 80 135 101 126 112C118 122 100 125 80 125C60 125 42 122 34 112C25 101 26 80 32 58C38 39 56 32 80 32Z', ex: [45, 115], ey: 76, ek: 0.8, ck: [39, 121, 96], paws: [56, 104, 153], coat: 'cape',
      back: ears(33, 47, 11, 0.5),
      face: '<path class="muzzle" d="M49 95C49 81 62 76 80 76C98 76 111 81 111 95V105C111 118 98 122 80 122C62 122 49 118 49 105Z"/><ellipse class="ink" cx="70" cy="88" rx="3.400" ry="4.200" transform="rotate(18 70 88)"/><ellipse class="ink" cx="90" cy="88" rx="3.400" ry="4.200" transform="rotate(-18 90 88)"/><path class="line" d="M80 98V103M70 105Q75 109 80 103Q85 109 90 105"/>',
      top: `${hat('newsboy', 48, 0.86)}<g class="mikan"><g transform="translate(16 -21) scale(.8)"><path class="peel" d="M80 0C97 0 106 9 106 19C106 30 95 37 80 37C65 37 54 30 54 19C54 9 63 0 80 0Z"/><ellipse class="light" cx="68" cy="11" rx="8" ry="4" transform="rotate(-28 68 11)"/><path class="peel-dot" d="M90 24h.1M97 18h.1M84 30h.1"/><path class="sprout-leaf" d="M80 2C84 -11 99 -13 105 -8C103 2 92 8 80 2Z"/><circle class="peel-top" cx="80" cy="2.500" r="2.600"/></g></g>`,
    },
    hamster: {
      head: 'M80 30C108 30 127 44 131 64C147 73 149 104 133 114C119 123 99 124 80 124C61 124 41 123 27 114C11 104 13 73 29 64C33 44 52 30 80 30Z', ex: [57, 103], ey: 82, ck: [35, 125, 99], paws: [58, 102, 141], coat: 'trench',
      back: ears(38, 42, 15, 0.58),
      patch: '<path class="pale" d="M80 30C88 48 86 70 98 82C112 74 134 74 152 88V130H8V88C26 74 48 74 62 82C74 70 72 48 80 30Z"/>',
      face: `<path class="nose-pink" d="M75.500 90Q80 87.500 84.500 90Q83 94.600 80 94.600Q77 94.600 75.500 90Z"/>${omega(80, 96)}<path class="teeth" d="M77 99.600H83V103Q83 104.600 81.600 104.600H78.400Q77 104.600 77 103Z"/><path class="line thin" d="M23 89L10 86M23 96L10 98M137 89L150 86M137 96L150 98"/>`,
      hold: '<g transform="rotate(-5 80 140)"><rect class="note-back" x="62" y="124" width="36" height="31" rx="4"/><rect class="note" x="65" y="127" width="30" height="26" rx="2.500"/><path class="note-line" d="M70 135H90M70 141H90M70 147H82"/><path class="note-ring" d="M70 121V127M76.700 121V127M83.300 121V127M90 121V127"/></g>',
      top: hat('deerstalker', 53, 0.78, 4),
    },
    panda: {
      ex: [55, 105], ey: 88, ck: [32, 128, 104], coat: 'trench',
      back: '<g class="ear el"><circle class="black" cx="31" cy="41" r="17"/></g><g class="ear er"><circle class="black" cx="129" cy="41" r="17"/></g>',
      patch: '<path class="mask" d="M66 75C74 85 68 102 55 106C43 109 35 99 40 87C45 75 58 67 66 75ZM94 75C86 85 92 102 105 106C117 109 125 99 120 87C115 75 102 67 94 75Z"/>',
      face: `${nose(96, 0.86)}${omega(80, 102)}`,
      hold: '<path class="cane" d="M103 152L128 106"/><path class="sprout-leaf" d="M121 118C134 110 147 114 150 120C141 128 128 127 121 118Z"/><path class="sprout-leaf two" d="M127 108C124 94 132 84 139 83C143 94 138 105 127 108Z"/><path class="sprout-leaf" d="M114 131C102 126 98 116 101 111C111 112 117 121 114 131Z"/>',
      top: hat('bowler', 50, 0.84, 4),
    },
    seal: {
      head: 'M80 24C114 24 140 48 141 79C142 107 117 123 80 123C43 123 18 107 19 79C20 48 46 24 80 24Z', ex: [51, 109], ey: 85, ek: 1.18, ck: [34, 126, 103], paws: [56, 104, 153], coat: 'cape',
      back: '<path class="fur-deep" d="M100 160C124 158 138 152 150 140C156 142 158 148 154 153C162 153 166 158 164 164C150 174 124 176 100 172Z"/>',
      face: `<ellipse class="soft" cx="70" cy="103" rx="13" ry="10"/><ellipse class="soft" cx="90" cy="103" rx="13" ry="10"/>${nose(94, 0.92)}<path class="line" d="M80 98V102"/>${omega(80, 102)}<path class="spot-dot" d="M64 102h.1M67 107h.1M96 102h.1M93 107h.1"/>`,
      top: hat('deerstalker', 52, 0.98, -4),
    },
  };
  const headClip = (k) => (PARTS[k].head ? `in-${k}` : 'in-head');

  const animal = (k) => {
    const p = PARTS[k], ey = p.ey ?? 82, ek = p.ek ?? 1, [x1, x2] = p.ex ?? [56, 104], [c1, c2, cy] = p.ck ?? [40, 120, 100], [h1, h2, hy] = p.paws ?? [46, 114, 137], sleeve = p.coat === 'trench';
    // 트렌치코트는 소매까지 손을 따라다닌다. 망토는 자락 아래로 손만 나온다
    const paw = (side, x) => `<g class="paw ${side}">${sleeve ? `<path class="cloth-deep" d="M${x - 11.5} ${hy + 3}Q${x} ${hy + 10} ${x + 11.5} ${hy + 3}L${x + 11} ${hy + 14}Q${x} ${hy + 20} ${x - 11} ${hy + 14}Z"/>` : ''}<ellipse cx="${x}" cy="${hy}" rx="10" ry="11.5"/><path class="toes" d="M${x - 3.4} ${hy - 10}V${hy - 5.5}M${x + 3.4} ${hy - 10}V${hy - 5.5}"/></g>`;
    // 눈을 질끈 감을 때 어깨에서 볼까지 이어지는 팔. 이것이 없으면 손이 떠 보인다
    const reach = (x, s) => `<path class="reach${sleeve ? ' in-sleeve' : ''}" d="M${80 + s * 32} 138Q${x + s * 14} ${cy + 32} ${x - s} ${cy + 15}"/>`;
    // 볼을 누를 때와 돋보기를 들 때 손이 갈 거리
    const rig = `--l1:${c1 + 1 - h1}px;--l2:${c2 - 1 - h2}px;--up:${cy + 11 - hy}px;--gx:${127 - h2}px;--gy:${140 - hy}px`;
    return `<div class="move"><svg class="beast ${k}" viewBox="-12 -24 184 204" style="${rig}">
      <g class="trail">${p.back}</g>
      <g class="feet"><ellipse class="fur-deep fl" cx="63" cy="172" rx="13" ry="7.5"/><ellipse class="fur-deep fr" cx="97" cy="172" rx="13" ry="7.5"/></g>
      <path class="fur" d="${BODY}"/>${COATS[p.coat]}
      <g class="nod"><path class="fur" d="${p.head ?? HEAD}"/><g clip-path="url(#${headClip(k)})">${p.patch ?? ''}<path class="shade" d="M14 128V92C34 124 126 124 146 92V128Z"/></g>
        ${cheek(c1, cy)}${cheek(c2, cy)}${p.face}
        <g class="eyes open">${eye(x1, ey, ek)}${eye(x2, ey, ek)}</g><g class="eyes glad">${joy(x1, ey)}${joy(x2, ey)}</g>${tight(x1, x2, ey)}${p.top}${sweat(135, 56)}</g>
      <g class="tool"><path class="grip" d="M138 124L126 143"/><circle class="lens" cx="149" cy="106" r="20"/><path class="gleam" d="M137 103Q139.500 95 147 93.500"/></g>
      ${p.hold ? `<g class="hold">${p.hold}</g>` : ''}${reach(c1, -1)}${paw('pl', h1)}${reach(c2, 1)}${paw('pr', h2)}</svg><span class="say"></span></div>`;
  };

  // ── 숨은 꾀꼬리. 큰 도토리 모자를 썼다 ──
  const ROUND = 'M80 40C119 40 143 74 143 112C143 149 116 168 80 168C44 168 17 149 17 112C17 74 41 40 80 40Z';
  const WING = '<g class="wing"><path class="kko-wing" d="M26 112C9 116 1 132 6 148C21 150 35 140 37 124Z"/><path class="kko-tip" d="M6 148C3.500 140 4 133 7 127C10 135 17 140 26 142C20 147 13 149 6 148Z"/></g>';
  const nut = () => `<svg class="kko" viewBox="-6 -8 172 188">
    <path class="kko-tail" d="M126 142C142 144 154 152 163 150C162 139 150 126 136 122Z"/>
    <path class="kko-foot" d="M64 164V173M64 173L56 176M64 173V177M64 173L72 176M96 164V173M96 173L88 176M96 173V177M96 173L104 176"/>
    <path class="kko-body" d="${ROUND}"/><g clip-path="url(#in-round)"><path class="kko-shade" d="M8 178V120C30 176 130 176 152 120V178Z"/><ellipse class="kko-belly" cx="80" cy="156" rx="38" ry="24"/></g>
    ${WING}<g transform="translate(160 0) scale(-1 1)">${WING}</g>
    ${cheek(38, 125, 1.1)}${cheek(122, 125, 1.1)}<g class="eyes open">${eye(51, 108, 1.22)}${eye(109, 108, 1.22)}</g><g class="eyes glad">${joy(51, 108)}${joy(109, 108)}</g>
    <g class="beak"><path class="beak-low" d="M74.300 120Q80 131.400 85.700 120Z"/><path class="beak-top" d="M71.500 119Q75.300 112.400 80 111.900Q84.700 112.400 88.500 119Q80 125.700 71.500 119Z"/></g>
    <g transform="translate(80 63) rotate(-5) scale(.84) translate(-80 -70)"><g class="acorn"><path class="acorn-stem" d="M80 16Q78 4 86 -2"/><path class="acorn-leaf" d="M84 1C94 -10 112 -8 117 0C110 12 94 13 84 1Z"/><path class="acorn-vein" d="M89 1Q100 3 110 0"/>
      <path class="acorn-cap" d="M24 66C24 34 48 14 80 14C112 14 136 34 136 66C136 77 121 81 80 81C39 81 24 77 24 66Z"/>
      <path class="acorn-hatch" d="M34 40Q52 60 58 79M52 24Q74 48 82 80M78 15Q100 40 108 79M104 19Q122 40 128 72M126 40Q108 60 102 79M108 24Q86 48 78 80M82 15Q60 40 52 79M56 19Q38 40 32 72"/>
      <path class="acorn-rim" d="M24 66C24 77 39 81 80 81C121 81 136 77 136 66C134 72 118 75 80 75C42 75 26 72 24 66Z"/><ellipse class="acorn-light" cx="52" cy="34" rx="15" ry="6.500" transform="rotate(-32 52 34)"/></g></g>
    ${sweat(142, 84)}</svg>`;

  // 그림 안에서 잘라 낼 때 쓰는 틀. 쪽마다 한 번, 공유 그림에도 넣는다
  const clip = (id, d) => `<clipPath id="${id}"><path d="${d}"/></clipPath>`;
  const CLIPS = `${clip('in-head', HEAD)}${clip('in-round', ROUND)}${Object.keys(PARTS).filter((k) => PARTS[k].head).map((k) => clip(`in-${k}`, PARTS[k].head)).join('')}`;
  return { animal, nut, eye, cheek, CLIPS };
})();
