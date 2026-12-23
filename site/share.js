// 결과를 그림으로 그려 나눈다. 1080 x 1350, 화면과 같은 그림을 쓴다
window.Share = (() => {
  const { animal, nut, paper, paint, make, letters, ACORN, CLIPS } = window.Art, { ORDER, levelText, foundText, weekText, certBody } = window.Cards;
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

  const lines = (g, text, max) => { const out = ['']; text.split(' ').forEach((word) => { const next = out.at(-1) ? `${out.at(-1)} ${word}` : word; if (g.measureText(next).width > max && out.at(-1)) out.push(word); else out[out.length - 1] = next; }); return out; };
  const token = (() => { const cache = {}; return (n) => { if (!cache[n]) { const e = make('i'); e.style.color = `var(${n})`; document.querySelector('.page').append(e); cache[n] = getComputedStyle(e).color; e.remove(); } return cache[n]; }; })();

  const draw = async (d, hideName) => {
    await Promise.all(['900 60px', '700 40px', '400 34px'].map((f) => document.fonts.load(`${f} CookieRun`)));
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

    const name = hideName ? '' : d.name; let size = 104; g.font = `900 ${size}px ${FONT}`; while (size > 52 && g.measureText(d.name).width > pw - 170) { size -= 6; g.font = `900 ${size}px ${FONT}`; }
    const nut1 = name ? null : await toImage(ACORN, 74), many = letters(d.name), pitch = Math.min(84, (pw - 170) / many);
    const nameAt = (y) => { if (name) say(name, y, `900 ${size}px`); else for (let i = 0; i < many; i++) { const k = Math.min(1, pitch / 84); g.drawImage(nut1.img, W / 2 + (i - many / 2) * pitch + (pitch - nut1.w * k) / 2, y - 80 * k, nut1.w * k, nut1.h * k); } };
    const block = (text, y, font, gap, max = pw - 170) => { g.font = `${font} ${FONT}`; const ls = lines(g, text, max); ls.forEach((l, i) => say(l, y + i * gap, font)); return y + ls.length * gap; };

    const FOOT = H - 78, stand = (a, x, up = 0) => put(a, x - a.w / 2, FOOT - a.h - up);
    if (safe) {
      put(await toImage(paper('wreath'), 344), W / 2 - 172, py + 38); put(await toImage(nut(), 204, 'happy'), W / 2 - 102, py + 104);
      put(await toImage(paper('ribbon'), 560), W / 2 - 280, py + 332); say('안 들킴 증서', py + 396, '900 48px', token('--c-on-action'));
      nameAt(py + 556); block(certBody(d), py + 626, '400 31px', 46, pw - 176);
      await seal(px + pw - 148, py + ph - 122, 176); say(weekText(d.week), py + ph - 122, '700 32px', undefined, px + 88, 'left'); say('여섯 탐정 모두 찾기 실패', py + ph - 80, '400 28px', undefined, px + 88, 'left');
      const six = await Promise.all(ORDER.map((k) => toImage(animal(k), 158))); six.forEach((f, i) => stand(f, W / 2 + (i - 2.5) * 172, (i % 2) * 16));
    } else {
      const faces = await Promise.all(ORDER.map((k) => toImage(animal(k), 122)));
      faces.forEach((f, i) => { g.save(); if (i >= d.spots) { g.globalAlpha = 0.24; g.filter = 'grayscale(1)'; } put(f, W / 2 - 366 + i * 122, py + 92); g.restore(); });
      say(foundText(d.spots).join(''), py + 300, '700 40px');
      nameAt(py + 450); say(levelText(d.spots), py + 534, '900 56px');
      const said = `“${d.line.map((x, i) => (i === 1 && hideName ? '○'.repeat(many) : x)).join('')}”`; block(said, py + 630, '400 32px', 50, pw - 190); say(weekText(d.week), py + ph - 74, '700 30px');
      // 찾은 친구들이 꾀꼬리 곁에 서 있다
      const near = await Promise.all(ORDER.slice(0, d.spots).map((k) => toImage(animal(k), 158))); near.forEach((f, i) => stand(f, W / 2 + (i % 2 ? 1 : -1) * (172 + Math.floor(i / 2) * 150))); stand(await toImage(nut(), 168), W / 2);
    }
    say('출처: GenRank.com', H - 26, '400 26px');
    return c;
  };

  const text = (d, hideName) => `${hideName ? '나만 아는 이름' : `‘${d.name}’`}, AI ${d.spots ? `${d.spots}곳에 들켰어요` : `${ORDER.length}곳 모두 못 찾았어요. 못 찾겠다 꾀꼬리!`}`;
  // 링크에는 이름을 넣지 않는다. 종류, 글자 수, 들킨 곳 수만 간다
  const link = (d) => { const u = new URL(location.href.split(/[?#]/)[0]); u.search = new URLSearchParams({ f: d.spots, k: d.kind ?? '', n: letters(d.name) }); return u.href; };

  const open = (d, toast) => {
    const box = document.querySelector('.share'), pic = box.querySelector('.share-pic'), hide = box.querySelector('[name=hide]'); let file, ready, turn = 0;
    hide.checked = d.spots === 0; const free = () => pic.src.startsWith('blob:') && URL.revokeObjectURL(pic.src);
    const render = () => { const mine = ++turn; ready = draw(d, hide.checked).then((c) => new Promise((r) => c.toBlob(r, 'image/png'))).then((b) => { if (mine !== turn) return; free(); file = new File([b], '못-찾겠다-꾀꼬리.png', { type: 'image/png' }); pic.src = URL.createObjectURL(b); pic.alt = `${hide.checked ? '이름을 가린' : d.name} 결과 이미지`; }).catch(() => toast('이미지를 만들지 못했어요. 링크로 공유해 주세요')); };
    free(); pic.removeAttribute('src'); pic.alt = ''; hide.onchange = render; render();
    box.querySelector('[data-do=send]').onclick = async () => {
      await ready; const what = { text: text(d, hide.checked), url: link(d) }, withPic = file && { ...what, files: [file] };
      try { if (withPic && navigator.canShare?.(withPic)) await navigator.share(withPic); else if (navigator.share) await navigator.share(what); else { await navigator.clipboard.writeText(`${what.text}\n${what.url}`); toast('결과와 링크를 복사했어요. 원하는 곳에 붙여넣으세요'); } } catch (e) { if (e.name !== 'AbortError') toast('공유하지 못했어요. 이미지를 저장해서 보내 보세요'); }
    };
    box.querySelector('[data-do=save]').onclick = async () => { await ready; if (!file) return; const a = make('a'); a.href = pic.src; a.download = file.name; a.click(); toast('이미지를 저장했어요'); };
    box.querySelector('[data-do=copy]').onclick = async () => { try { await navigator.clipboard.writeText(link(d)); toast('링크를 복사했어요'); } catch { toast('링크를 복사하지 못했어요'); } };
    box.showModal();
  };
  return { open, draw };
})();
