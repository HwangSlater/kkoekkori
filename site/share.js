// 결과를 그림으로 그려 나눈다. 1080 x 1350, 화면과 같은 그림을 쓴다
window.Share = (() => {
  const { animal, nut, paper, paint, make, ACORN, CLIPS } = window.Art, { ORDER, crewOf, sizeOf, ieyo, stateText, foundText, dateText, fromText, certBody, certNo } = window.Cards, { seal: hideIn, mask, lettersOf } = window.Secret;
  const W = 1080, H = 1350, FONT = 'CookieRun, sans-serif', IDLE_PX = 300;
  const PAINTED = ['fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'stroke-dasharray', 'opacity', 'transform', 'transform-origin', 'transform-box', 'font-family', 'font-size', 'font-weight', 'text-anchor'];

  // 화면의 색을 그대로 입힌 SVG 를 그림으로 바꾼다. 하나 만들 때마다 화면에 차례를 넘겨 멈추지 않게 하고, 만든 것은 다시 쓴다
  const made = new Map();
  const toImage = async (art, w, mood = '') => {
    const key = `${mood}|${w}|${art}`; if (made.has(key)) return made.get(key);
    await new Promise((r) => { setTimeout(r); });
    const box = make('div', '', `share-stage ${mood}`); box.style.cssText = `position:fixed;left:-9999px;top:0;width:${IDLE_PX}px`; paint(box, art);
    document.querySelector('.page').append(box);
    const svg = box.querySelector('svg');
    svg.querySelectorAll('text').forEach((t) => t.remove()); svg.style.animation = 'none'; svg.querySelectorAll('*').forEach((el) => { el.style.animation = 'none'; el.style.transition = 'none'; });
    const all = [...svg.querySelectorAll('*')].map((el) => { const c = getComputedStyle(el); return [el, PAINTED.map((p) => [p, c.getPropertyValue(p)])]; });
    all.forEach(([el, list]) => list.forEach(([p, v]) => v && v !== 'none' ? el.style.setProperty(p, v) : p === 'fill' && el.style.setProperty(p, 'none')));
    const [, , vw, vh] = svg.getAttribute('viewBox').split(' ').map(Number), h = w * vh / vw;
    svg.setAttribute('xmlns', svg.namespaceURI); svg.setAttribute('width', w); svg.setAttribute('height', h);
    svg.insertAdjacentHTML('afterbegin', `<defs>${CLIPS}</defs>`); // lint:allow inner-html art.js 의 고정 그림 틀만 넣음, 입력값 없음
    const text = new XMLSerializer().serializeToString(svg); box.remove();
    const img = new Image(); img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(text)}`; await img.decode();
    made.set(key, { img, w, h }); return made.get(key);
  };

  // 줄 나누기. 낱말 하나가 한 줄보다 길면 글자에서 자른다. most 줄을 넘으면 마지막 줄을 …로 끝낸다
  const lines = (g, text, max, most = Infinity) => {
    const wide = (s) => g.measureText(s).width > max, out = [''];
    text.split(' ').forEach((word) => {
      const next = out.at(-1) ? `${out.at(-1)} ${word}` : word; if (!wide(next)) { out[out.length - 1] = next; return; }
      if (out.at(-1)) out.push('');
      [...word].forEach((c) => { if (wide(out.at(-1) + c)) out.push(c); else out[out.length - 1] += c; });
    });
    if (out.length > most) { let end = out[most - 1]; while (wide(`${end}…`)) end = end.slice(0, -1); return [...out.slice(0, most - 1), `${end.trimEnd()}…`]; }
    return out;
  };
  // 줄 수는 그대로 두고 폭을 줄여 줄 길이를 고르게 한다. 마지막 줄에 낱말 하나만 남지 않게
  const even = (g, text, max, most) => { const STEP = 24; let best = lines(g, text, max, most); if (best.length < 2 || best.at(-1).endsWith('…')) return best; const n = best.length; for (let w = max - STEP; w > max / 2; w -= STEP) { const next = lines(g, text, w, most); if (next.length > n) break; best = next; } return best; };
  const token = (() => { const cache = {}; return (n) => { if (!cache[n]) { const e = make('i'); e.style.color = `var(${n})`; document.querySelector('.page').append(e); cache[n] = getComputedStyle(e).color; e.remove(); } return cache[n]; }; })();

  // 글꼴이 늦으면 FONT_MS 까지만 기다려 먼저 그리고, 글꼴이 오면 open 이 다시 그린다
  const FONT_MS = 3000, letters = { ready: false }; const loadFonts = () => (letters.all ??= Promise.all(['900 60px', '700 40px', '400 34px'].map((f) => document.fonts.load(`${f} CookieRun`))).then(() => { letters.ready = true; }, () => { letters.all = null; }));
  const draw = async (d, hideName) => {
    await Promise.race([loadFonts(), new Promise((r) => { setTimeout(r, FONT_MS); })]);
    const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true }), safe = d.spots === 0;
    const put = (a, x, y) => g.drawImage(a.img, x, y, a.w, a.h);
    const say = (text, y, font, color = token('--c-text'), x = W / 2, align = 'center') => { g.font = `${font} ${FONT}`; g.fillStyle = color; g.textAlign = align; g.fillText(text, x, y); };
    const hill = (path, color, dy) => { g.save(); g.translate(0, dy); g.scale(W / 1440, 1.25); g.fillStyle = color; g.fill(new Path2D(path)); g.restore(); };

    // 하늘과 언덕
    const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, token('--sky')); sky.addColorStop(0.7, token('--c-bg')); g.fillStyle = sky; g.fillRect(0, 0, W, H);
    hill('M0 130C190 40 430 40 660 120S1130 190 1440 70V600H0Z', token('--hill-far'), 760); hill('M0 230C250 120 520 150 770 215S1210 260 1440 165V600H0Z', token('--hill-mid'), 800); hill('M0 312C300 238 640 232 960 286S1320 322 1440 278V600H0Z', token('--hill-front'), 830);

    // 도장. 그림 속 글자에는 글꼴이 안 따라와서 글자는 여기서 쓴다
    const seal = async (cx, cy, w) => {
      const s = await toImage(paper('stamp'), w), k = w / 140, ring = [...'못 찾겠다 꾀꼬리']; g.save(); g.translate(cx, cy); g.rotate(-12 * Math.PI / 180); put(s, -w / 2, -w / 2);
      say('안', -4 * k, `900 ${25 * k}px`, token('--c-action'), 0); say('들킴', 21 * k, `900 ${25 * k}px`, token('--c-action'), 0);
      g.font = `900 ${12.5 * k}px ${FONT}`; const step = ring.map((c) => g.measureText(c).width / (44.5 * k)); let a = -step.reduce((x, y) => x + y) / 2;
      ring.forEach((c, i) => { g.save(); g.rotate(a + step[i] / 2); g.fillText(c, 0, -42 * k); g.restore(); a += step[i]; }); g.restore();
    };

    // 종이
    const px = 110, py = 196, pw = W - 220, ph = 900, m = 20;
    g.save(); g.shadowColor = token('--shade-ink'); g.shadowBlur = 40; g.shadowOffsetY = 16; g.fillStyle = token('--c-bg'); g.beginPath(); g.rect(px, py, pw, ph);
    const nx = Math.round(pw / (2 * m)), ny = Math.round(ph / (2 * m)); for (let i = 0; i <= nx; i++) for (const y of [py, py + ph]) { const x = px + i * pw / nx; g.moveTo(x + m, y); g.arc(x, y, m, 0, 7); } for (let i = 0; i <= ny; i++) for (const x of [px, px + pw]) { const y = py + i * ph / ny; g.moveTo(x + m, y); g.arc(x, y, m, 0, 7); }
    g.fill(); g.restore();
    g.strokeStyle = token('--c-accent'); g.lineWidth = 5; g.beginPath(); g.roundRect(px + 26, py + 26, pw - 52, ph - 52, 34); g.stroke();

    g.save(); g.shadowColor = token('--shade-ink'); g.shadowOffsetY = 7; g.font = `900 88px ${FONT}`; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 20; g.strokeStyle = token('--c-bg'); g.strokeText('못 찾겠다 꾀꼬리!', W / 2, 134); g.restore(); say('못 찾겠다 꾀꼬리!', 134, '900 88px');
    const sprig = await toImage(paper('sprig'), 118); [[px + 28, py + 28, 0], [px + pw - 28, py + 28, 90], [px + pw - 28, py + ph - 28, 180], [px + 28, py + ph - 28, 270]].forEach(([x, y, r]) => { g.save(); g.translate(x, y); g.rotate(r * Math.PI / 180); put(sprig, 0, 0); g.restore(); });

    // 이름: 한 줄에 들어갈 때까지 줄이고, 그래도 넘치면 작은 글씨로 여러 줄에 쓴다. y 는 마지막 줄의 자리
    const SMALL = 52, TINY = 40, wide = pw - 170; let size = 104, rows = [d.name]; g.font = `900 ${size}px ${FONT}`; while (size > SMALL && g.measureText(d.name).width > wide) { size -= 6; g.font = `900 ${size}px ${FONT}`; }
    if (g.measureText(d.name).width > wide) { size = TINY; g.font = `900 ${size}px ${FONT}`; rows = even(g, d.name, wide); }
    const nut1 = hideName ? await toImage(ACORN, 74) : null, many = lettersOf(d.name).length, pitch = Math.min(84, wide / many);
    const nameAt = (y) => { if (!nut1) rows.forEach((r, i) => say(r, y - (rows.length - 1 - i) * size * 1.2, `900 ${size}px`)); else for (let i = 0; i < many; i++) { const k = Math.min(1, pitch / 84); g.drawImage(nut1.img, W / 2 + (i - many / 2) * pitch + (pitch - nut1.w * k) / 2, y - 80 * k, nut1.w * k, nut1.h * k); } };
    const block = (text, y, font, gap, max = wide, most = undefined, split = even) => { g.font = `${font} ${FONT}`; const ls = split(g, text, max, most); ls.forEach((l, i) => say(l, y + i * gap, font)); return y + ls.length * gap; };

    const FOOT = H - 78, stand = (a, x, up = 0) => put(a, x - a.w / 2, FOOT - a.h - up);
    if (safe) {
      put(await toImage(paper('wreath'), 344), W / 2 - 172, py + 38); put(await toImage(nut(), 204, 'happy'), W / 2 - 102, py + 104);
      put(await toImage(paper('ribbon'), 560), W / 2 - 280, py + 332); say('안 들킴 증서', py + 396, '900 48px', token('--c-on-action'));
      nameAt(py + 556 + (rows.length > 1 ? 24 : 0)); block(certBody(d), py + 636, '400 31px', 44, pw - 150, undefined, lines); // 끝줄이 짧아야 도장과 안 겹친다
      await seal(px + pw - 148, py + ph - 122, 176); say(`${dateText(d.week)} 기준`, py + ph - 118, '700 30px', undefined, px + 88, 'left'); say(certNo(d), py + ph - 78, '400 28px', undefined, px + 88, 'left');
      const six = await Promise.all(ORDER.map((k) => toImage(animal(k), 158))); six.forEach((f, i) => stand(f, W / 2 + (i - 2.5) * 172, (i % 2) * 16));
    } else {
      const crew = crewOf(d), faces = await Promise.all(ORDER.map((k) => toImage(animal(k), 122)));
      faces.forEach((f, i) => { g.save(); if (!crew.includes(ORDER[i])) { g.globalAlpha = 0.24; g.filter = 'grayscale(1)'; } put(f, W / 2 - 366 + i * 122, py + 92); g.restore(); });
      say(foundText(d.spots).join(''), py + 300, '700 40px');
      nameAt(py + 450); say(stateText(d), py + 534, '900 56px');
      const said = d.line && `“${hideName ? mask([d.name, d.line[1]], d.line.join('')) : d.line.join('')}”`; block(said || fromText(d), py + 630, '400 32px', 48, pw - 190, 4); if (said) say(`${dateText(d.said_on ?? d.week)} 답변`, py + ph - 66, '700 28px');
      // 찾은 친구들이 꾀꼬리 곁에 서 있다
      const near = await Promise.all(crew.map((k) => toImage(animal(k), 158))); near.forEach((f, i) => stand(f, W / 2 + (i % 2 ? 1 : -1) * (172 + Math.floor(i / 2) * 150))); stand(await toImage(nut(), 168), W / 2);
    }
    say('출처: GenRank.com', H - 26, '400 26px');
    return c;
  };

  const text = (d, hideName) => (hideName ? `${d.spots ? `AI ${d.spots}곳에 들킨` : `AI ${ORDER.length}곳도 못 찾은`} ${ieyo(sizeOf(d))}. 무슨 이름인지 맞혀 보세요!` : `‘${d.name}’, ${d.spots ? `AI ${d.spots}곳에 들켰어요. 내 최애도 들켰는지 찾아보세요` : `AI ${ORDER.length}곳의 최근 추천에 ${d.notMine ? '찾던 뜻으로는 ' : ''}안 나왔어요. 못 찾겠다 꾀꼬리!`}`);
  // 이름을 가리면 친구가 맞혀 보는 쪽으로, 아니면 바로 이 결과로 이어진다. 이름은 서버로 가지 않게 # 뒤에 둔다
  const QUIZ = 'quiz', SLOW_MS = 600, HELD = matchMedia('(pointer: coarse)').matches; // HELD: 앱 안의 브라우저는 파일을 못 받는 일이 있어 길게 눌러 저장하라고 알린다. SLOW_MS: 그리는 데 이보다 오래 걸리면 기다려 달라고 적는다
  const link = (d, hideName, tip) => { const u = new URL(hideName ? QUIZ : 'find', location.href); u.hash = hideName ? hideIn({ name: d.name, tip, notMine: d.notMine, sense: d.sense }) : encodeURIComponent(d.name) + (d.sense ? `&in=${encodeURIComponent(d.sense)}` : '') + (d.notMine ? '&not' : ''); return u.href; };

  // 맞혀 보라고 보낼 때(quiz)는 이름 가리기를 켜고 연다
  const open = (d, toast, quiz = false) => {
    const box = document.querySelector('.share'), pic = box.querySelector('.share-pic'), hide = box.querySelector('[name=hide]'), tip = box.querySelector('[name=tip]'), note = box.querySelector('.share-note'), save = box.querySelector('[data-do=save]'), wait = box.querySelector('.share-wait'), copyText = box.querySelector('[data-do=copy] span'); let file, turn = 0;
    const tell = () => { tip.hidden = !hide.checked; copyText.textContent = hide.checked ? '문제 링크 복사' : '결과 링크 복사';  note.textContent = hide.checked ? '친구가 링크를 열면 이름을 맞혀 볼 수 있어요. 못 맞히면 정답도 볼 수 있어요.' : '링크를 열면 이 결과가 바로 보여요.'; };
    const url = () => link(d, hide.checked, tip.value.trim());
    hide.checked = quiz || d.spots === 0; tip.value = ''; tell(); const free = () => pic.src.startsWith('blob:') && URL.revokeObjectURL(pic.src);
    // 다시 그리는 동안 앞의 그림이 나가지 않게 지우고 저장을 쉬게 한다. 공유는 이미지 없이 글과 링크만으로도 되므로 늘 누를 수 있다
    const render = async () => {
      const mine = ++turn; file = null; save.disabled = true; pic.classList.add('is-busy'); const slow = setTimeout(() => { wait.hidden = false; }, SLOW_MS);
      try {
        const blob = await new Promise((r, x) => { draw(d, hide.checked).then((c) => c.toBlob((b) => (b ? r(b) : x(new Error('빈 이미지'))), 'image/png'), x); }); if (mine !== turn) return;
        free(); file = new File([blob], '못-찾겠다-꾀꼬리.png', { type: 'image/png' }); pic.src = URL.createObjectURL(blob); pic.alt = `${hide.checked ? '이름을 가린' : d.name} 결과 이미지`;
      } catch { if (mine !== turn) return; free(); pic.removeAttribute('src'); toast('이미지를 만들지 못했어요. 링크로 공유해 주세요'); }
      clearTimeout(slow); wait.hidden = true; save.disabled = !file; pic.classList.remove('is-busy');
      if (file && !letters.ready) loadFonts().then(() => { if (mine === turn && box.open && letters.ready) render(); }); // 다른 글꼴로 그렸으면 쿠키런이 온 뒤 다시
    };
    free(); pic.removeAttribute('src'); pic.alt = ''; hide.onchange = () => { tell(); render(); }; render();
    const copy = async (words, done, fail) => { try { await navigator.clipboard.writeText(words); toast(done); } catch { toast(fail); } };
    box.querySelector('[data-do=send]').onclick = async () => {
      const what = { text: text(d, hide.checked), url: url() }, withPic = file && { ...what, files: [file] };
      try { if (withPic && navigator.canShare?.(withPic)) { await navigator.share(withPic); return; } if (navigator.share) { await navigator.share(what); return; } }
      catch (e) { if (e.name === 'AbortError') return; } // 공유 창을 못 여는 브라우저는 복사로 넘어간다
      copy(`${what.text}\n${what.url}`, '결과와 링크를 복사했어요. 원하는 곳에 붙여넣으세요', '공유하지 못했어요. 이미지를 저장해서 보내 보세요');
    };
    box.querySelector('[data-do=save]').onclick = () => { if (!file) return; const a = make('a'); a.href = pic.src; a.download = file.name; a.click(); toast(HELD ? '저장되지 않으면 이미지를 길게 눌러 보세요' : '이미지를 저장했어요'); };
    box.querySelector('[data-do=copy]').onclick = () => copy(url(), `${hide.checked ? '문제' : '결과'} 링크를 복사했어요`, '링크를 복사하지 못했어요. 이미지를 저장해서 보내 보세요');
    box.showModal();
  };
  return { open, draw };
})();
