// 결과 카드와 쪽지. 그림 틀만 paint 로 넣고 이름과 문장은 모두 textContent 로 넣는다
window.Cards = (() => {
  const { animal, thing, paper, letters, paint, make, fill } = window.Art;
  // 동물마다 맡은 AI. 앞은 DB 에 적힌 이름, 뒤는 화면에 쓰는 이름
  const CREW = { cat: ['ChatGPT', 'ChatGPT'], seal: ['Claude', 'Claude'], capybara: ['Gemini', 'Gemini'], hamster: ['구글', '구글 AI 개요'], puppy: ['네이버브리핑', '네이버 AI 브리핑'], panda: ['네이버탭', '네이버 AI탭'] };
  const ORDER = Object.keys(CREW), aiName = (key) => Object.values(CREW).find(([k]) => k === key)?.[1];
  // 이름을 추천한 AI 의 동물들. 어느 AI 인지 모르면 수만큼 앞에서부터
  const crewOf = (d) => (d.ais?.length ? ORDER.filter((k) => d.ais.includes(CREW[k][0])) : ORDER.slice(0, d.spots));
  const QUESTION = 'https://www.genrank.com/ko-kr/q/'; // lint:allow url GenRank 의 질문 쪽 주소. 답변이 어디서 왔는지 밝히는 링크
  const sourceOf = (d) => (/^[a-z0-9-]+$/.test(d.slug ?? '') ? QUESTION + d.slug : '');
  const NUM = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열'];
  const LEVEL = ['', '살짝 들켰어요', '꽤 들켰어요', '많이 들켰어요'];
  const UNSEEN = '여섯 탐정 모두 못 찾음';
  const LONG = 10, PLACES = 6; // 이보다 긴 이름은 증서에서 한 단계 작게 쓴다. 같은 이름이 나온 다른 지역은 이만큼만 보이고, 나머지는 누르면 펼친다

  const $ = (s, r) => r.querySelector(s);
  // 받침이 있는지. 숫자와 영문은 읽는 소리로 본다(1987은 칠, Silica Gel은 겔, Black Pink는 핑크, NewJeans는 진스, Club은 클럽, Apple은 애플, Chrome은 크롬)
  const CLOSED = /([013678lmn]|ng|ck|oo[kp]|(^|[^aeiou])[aeiou][bcgkpt]|[a-z][lmn]e)$/i;
  const batchim = (s) => { const word = s.trim().replace(/[^가-힣a-z0-9]+$/i, ''), last = word.at(-1) ?? ''; if (/[a-z0-9]/i.test(last)) return CLOSED.test(word); const c = last.charCodeAt(0) - 0xac00; return c >= 0 && c < 11172 && c % 28 > 0; };
  const eun = (s) => s + (batchim(s) ? '은' : '는'), eul = (s) => s + (batchim(s) ? '을' : '를'), ieyo = (s) => s + (batchim(s) ? '이에요' : '예요'), iga = (s) => s + (batchim(s) ? '이' : '가');
  const levelText = (spots) => LEVEL[Math.min(spots, LEVEL.length - 1)];
  // 들켰다가 다시 숨은 이름: 최근 날짜에도 같은 질문에 답을 받았는데, 어느 질문에서도 안 나왔다
  const hid = (d) => { const [now, ...past] = d.weeks ?? []; return Boolean(d.spots && d.sure !== false && d.last && d.last < d.week && now?.on === d.week && past.some((w) => w.ais.some((a) => now.all.includes(a)))); };
  const stateText = (d) => (hid(d) ? '들켰다가 다시 숨었어요' : levelText(d.spots));
  // 찾은 곳 수. 가운데 것은 굵게 쓴다
  const foundText = (spots) => (spots === ORDER.length ? ['', `AI ${spots}곳 모두`, '에서 나왔어요'] : [`AI ${ORDER.length}곳 중 `, `${spots}곳`, '에서 나왔어요']);
  // 추천 항목으로 꼽지 않고 문장에서 이름만 말한 AI 가 섞여 있으면(named 가 더 적으면) 「추천했다」고 하지 않는다
  const passing = (d) => d.named < d.spots, byAll = (d) => d.spots === ORDER.length, sumText = (d) => (byAll(d) && !passing(d) ? `AI ${d.spots}곳이 모두 추천했어요` : `AI ${byAll(d) ? `${d.spots}곳 모두` : `${ORDER.length}곳 중 ${d.spots}곳`}${passing(d) ? '의 답변에 나왔어요' : '이 추천했어요'}`);
  // 리틀 포레스트나 괴물처럼 한국과 일본에 제목이 같은 영화가 있으면 나눠 셀 수 없다
  const mixed = (d) => { const asked = [d.question, ...(d.also ?? []).map((q) => q.question)]; return d.kind === '영화' && [/한국|국내/, /일본/].every((r) => asked.some((q) => r.test(q ?? ''))); };
  const count = (n) => n.toLocaleString('ko-KR');
  const dayText = (iso) => { const [, m, d] = iso.split('-').map(Number); return `${m}월 ${d}일`; }, dateText = (iso) => `${iso.slice(0, 4)}년 ${dayText(iso)}`;
  // ── 같은 질문에 AI 마다 뭐라고 했는지 ──
  // 서버가 문장을 하나만 주면(says 를 아직 모르는 DB) 그 하나로 보인다
  const saysOf = (d) => (d.says?.length ? d.says : d.line ? [{ ai: d.said_by, on: d.said_on ?? d.week, line: d.line }] : []);
  const namesOf = (ais) => ais.map(aiName).join(', '), WEEK_MS = 7 * 86400000;
  // 날짜마다 달라진 점. weeks 는 같은 질문을 물어본 주(최근부터): ais 는 이 이름을 추천한 AI, all 은 그날 답을 받은 AI. 두 날 모두 답한 AI 끼리만 견준다
  // last 는 어느 질문에서든 마지막으로 나온 날
  const newsOf = (weeks, last, only) => { // only: 추천 항목이 아니라 문장에서 이름만 말한 AI 가 섞여 있다. 그러면 「추천했다」 대신 「나왔다」고 적는다
    const did = only ? '나왔' : '추천했', also = (ais) => (only ? `${ais}의 답변에도 나왔어요` : `${ais}도 추천했어요`);
    const [now, before] = weeks, on = weeks.filter((w) => w.ais.length), answered = (w, ais) => ais.some((a) => w.all.includes(a)); if (!before || !on.length) return [];
    // 추천했던 AI 의 답을 그날 못 받았으면 「나오지 않았다」고 하지 않는다. 새로 나왔다는 말도 전에 답한 적이 있는 AI 일 때만 한다
    if (!now.ais.length && last > on[0].on) return [`이 질문에는 ${dayText(on[0].on)}까지 나왔고`, `${dayText(last)}에는 다른 질문에서 나왔어요`];
    if (!now.ais.length) return answered(now, on[0].ais) ? [`${dayText(on[0].on)}까지 ${did}고 ${dayText(now.on)}에는 나오지 않았어요`] : [];
    if (on.length === 1 && !weeks.slice(1).some((w) => answered(w, now.ais))) return [];
    const every = on.length === weeks.length, row = weeks.every((w, i) => !i || Date.parse(weeks[i - 1].on) - Date.parse(w.on) === WEEK_MS);
    if (every && row && new Set(weeks.flatMap((w) => w.ais)).size === weeks.flatMap((w) => w.ais).length) return [`${weeks.length}주 내내 나왔고`, only ? '매주 다른 AI의 답변이었어요' : '매주 다른 AI가 추천했어요'];
    const first = on.length === 1 ? `${dayText(now.on)}에 새로 나왔어요` : every && row ? `${weeks.length}주 내내 ${did}어요` : `물어본 ${weeks.length}주 중 ${on.length}주 동안 ${did}어요`;
    if (on.length === 1) return [first];
    const came = now.ais.filter((a) => before.all.includes(a) && !before.ais.includes(a)), back = came.filter((a) => on.slice(1).some((w) => w.ais.includes(a))), gone = before.ais.filter((a) => now.all.includes(a) && !now.ais.includes(a));
    const next = back.length ? `${dayText(before.on)}에 빠졌던 ${only ? `${namesOf(back)}의 답변에 다시 나왔어요` : `${iga(namesOf(back))} 다시 추천했어요`}` : came.length ? `${dayText(now.on)}에는 ${also(namesOf(came))}` : gone.length ? `${dayText(now.on)}에는 이 질문에서 ${iga(namesOf(gone))} 빠졌어요` : '';
    return next ? [first, next] : [first];
  };
  // 말풍선에 다 못 담은 AI: 같은 날 추천한 곳과, 다른 질문에서 추천한 곳
  const restOf = (d, says) => {
    const said = says.length ? says.map((s) => s.ai) : [d.said_by], weeks = d.weeks ?? [], day = weeks.find((w) => w.on === (says[0]?.on ?? d.said_on))?.ais.filter((a) => !said.includes(a)) ?? [];
    const here = new Set([...said, ...weeks.flatMap((w) => w.ais)]), other = (d.ais ?? []).filter((a) => !here.has(a));
    return [day.length && (passing(d) ? `${namesOf(day)}의 답변에도 같은 날 나왔어요` : `${namesOf(day)}도 같은 날 추천했어요`), other.length && (passing(d) ? `다른 질문에서는 ${namesOf(other)}의 답변에도 나왔어요` : `${weeks.length ? '다른 질문에서는 ' : ''}${namesOf(other)}도 추천했어요`)].filter(Boolean);
  };
  // 문장이 언제 어떤 질문에서 나왔는지. 문장이 없으면 이름은 추천됐지만 답에 적힌 글자가 다른 것이다(매트릭스와 The Matrix)
  const fromText = (d) => { const who = aiName(d.said_by); return `${dayText(d.said_on ?? d.week)}, “${d.question}” 질문에 ${who ? `${iga(who)} ` : ''}${d.line ? (who ? '내놓은 답변이에요' : '나온 답변이에요') : '추천했어요. 답변에는 다른 표기로 적혀 있어요'}`; };

  const CERT = `
    <article class="cert"><div class="paper">
      ${['tl', 'tr', 'br', 'bl'].map((c) => `<i class="corner ${c}" aria-hidden="true">${paper('sprig')}</i>`).join('')}
      <div class="crest cheer" aria-hidden="true">${paper('wreath')}<span class="crest-kko happy" data-nut></span></div>
      <p class="cert-kind">${paper('ribbon')}<span>안 들킴 증서</span></p>
      <p class="cert-name"><span></span></p>
      <p class="cert-body"></p>
      <div class="seekers" aria-hidden="true">${ORDER.map((k) => `<span data-animal="${k}"></span>`).join('')}</div>
      <div class="cert-foot"><p><b class="cert-date"></b><span class="cert-no"></span></p>${paper('stamp')}</div>
    </div></article>`;
  // 「아니에요」를 누른 이름은 글자는 나왔지만 찾던 뜻이 아니었던 것이다
  const certBody = (d) => `위 이름은 AI ${ORDER.length}곳이 추천 질문 ${count(d.asked)}개에 내놓은 최근 답변에 ${d.notMine ? '찾던 뜻으로는 ' : ''}한 번도 나오지 않았기에 이 증서를 드립니다.`;
  const certNo = (d) => (d.up?.no ? `제 ${d.up.no}호` : d.notMine ? '찾던 뜻으로는 못 찾음' : UNSEEN);
  const certificate = (box, d) => {
    paint(box, CERT); fill(box);
    const name = $('.cert-name span', box);
    name.textContent = d.name; name.parentNode.classList.toggle('long', letters(d.name) > LONG);
    $('.cert-body', box).textContent = certBody(d);
    $('.cert-date', box).textContent = `${d.week.slice(0, 4)}년 ${`${dayText(d.week)} 기준`.replaceAll(' ', '\u00a0')}`; // 좁은 화면에서는 해 다음에서 줄을 바꾼다
    $('.cert-no', box).textContent = certNo(d);
  };
  // 날짜와 AI 이름은 줄 끝에서 둘로 나뉘지 않게 붙인다
  const glue = (t) => t.replace(/(월|네이버|구글|AI) (?=\d+일|AI|개요|브리핑)/g, '$1\u00a0');
  // GenRank 의 그 질문으로 가는 링크
  const FULL = 4, FLEETING = '10개 중 7개가 이렇게 한 주에만 나왔어요'; // 4주 치가 다 모인 종류의 이름을 세어 본 결과(이용 방법에 적은 것과 같다)
  const toQuestion = (slug, text) => { const a = make('a', text, 'link'); a.href = sourceOf({ slug }); a.target = '_blank'; a.rel = 'noopener'; return a; };
  const askedAt = (d) => (sourceOf(d) ? toQuestion(d.slug, 'GenRank.com에서 이 질문 보기') : null);
  const lines = (list, cls) => { const p = make('p', '', cls); p.append(...list.flatMap((t) => [make('span', glue(t)), ' '])); return p; };
  // 동물 하나. 이름은 곁에 글로 적거나 묶음(herd)이 대신 읽어 준다
  const GATHER_MS = 900, STEP_MS = 60; // 날짜마다 모이는 동물은 많으면 스물넷이라, 한꺼번에 그리지 않고 하나씩 불러 화면이 멈추지 않게 한다
  const gather = (pets) => pets.forEach((el, i) => setTimeout(() => { if (el.isConnected) paint(el, animal(el.dataset.later)); }, GATHER_MS + i * STEP_MS));
  const pet = (ai) => { const s = make('span', '', 'pet'); s.dataset.animal = ORDER.find((k) => CREW[k][0] === ai); s.setAttribute('aria-hidden', 'true'); return s; };
  // 물어본 말과 대답: 같은 질문에 AI 마다 뭐라고 추천했는지를 대화로 보이고, 아래에 날짜마다 추천한 동물을 모은다
  const caught = (box, d) => {
    const card = make('article', '', 'found'), says = saysOf(d), sure = d.sure !== false, weeks = sure ? d.weeks ?? [] : [], rest = sure ? restOf(d, says) : [], news = newsOf(weeks, d.last, passing(d)), kin = sure ? d.kin ?? [] : [], day = says[0]?.on; // 맞는지 아직 모르는 이름에는 「추천했다」는 말을 붙이지 않는다
    // 한 질문이 아니라 그동안의 답을 모두 더한 수다
    if (sure) card.append(lines([...(d.span > 1 ? [`최근 ${d.span}주 동안`] : []), ...(d.place && kin.some((k) => k.city) ? [`${d.place} 질문에서`] : []), sumText(d)], 'found-sum'));
    if (day) card.append(make('p', dayText(day), 'found-day')); // 대화의 날짜. 다른 날 한 말에는 이름 옆에 따로 적는다
    if (d.question) card.append(make('p', d.question, 'asker'));
    const ul = make('ul', '', 'answers'); says.forEach((s) => {
      const li = make('li'), say = make('div'), p = make('p'); p.append(s.line[0], make('mark', s.line[1]), s.line[2]);
      if (aiName(s.ai)) say.append(make('b', aiName(s.ai) + (s.on === day ? '' : `, ${dayText(s.on)}`)));
      say.append(p); li.append(...(aiName(s.ai) ? [pet(s.ai)] : []), say); ul.append(li);
    });
    // 문장이 없으면 이름은 추천됐지만 답에 적힌 글자가 다른 것이다
    if (says.length) card.append(ul); else card.append(lines([`${dayText(d.said_on ?? d.week)}에 ${aiName(d.said_by) ? `${iga(aiName(d.said_by))} ` : ''}추천했어요`, '답변에는 다른 표기로 적혀 있어요'], 'found-from'));
    if (rest.length) card.append(lines(rest, 'found-rest'));
    if (weeks.length > 1) {
      const row = make('div', '', 'days'); row.style.setProperty('--days', weeks.length); [...weeks].reverse().forEach((w) => {
        const day = make('div'), herd = make('span', '', 'herd'); herd.setAttribute('role', 'img'); herd.setAttribute('aria-label', w.ais.length ? namesOf(w.ais) : '나온 AI 없음');
        if (w.ais.length) herd.append(...ORDER.filter((k) => w.ais.includes(CREW[k][0])).map((k) => { const s = make('span', '', 'pet'); s.dataset.later = k; return s; })); else { const bush = make('i'); bush.dataset.prop = 'shrub'; herd.append(bush); }
        day.append(herd, make('span', dayText(w.on), 'day')); row.append(day);
      }); card.append(row);
    }
    if (news.length) card.append(lines(news, 'found-next'));
    if (sure && d.spots === 1 && d.seen?.length === 1 && d.span === FULL) card.append(lines(['AI 1곳에만 나온 이름은', FLEETING], 'found-next'));
    if (sure && mixed(d)) card.append(lines(['한국 영화와 일본 영화 질문에 모두 나왔어요.', '제목이 같은 다른 영화가 섞였을 수 있어요.'], 'found-next'));
    if (sourceOf(d)) { const p = make('p', '', 'found-link'); p.append(askedAt(d), ...(says.length ? [make('span', 'AI가 답한 그대로라 사실과 다를 수 있어요')] : [])); card.append(p); }
    const also = sure ? (d.also ?? []).filter(sourceOf) : [];
    if (also.length) {
      const box = make('details', '', 'found-also'), ul = make('ul'); box.append(make('summary', '다른 질문에서도 나왔어요'), ul);
      ul.append(...also.map((q) => { const li = make('li'); li.append(toQuestion(q.slug, q.question), ' ', make('span', glue(`${namesOf(q.ais)}, ${dayText(q.on)}까지 나왔어요`))); return li; })); card.append(box);
    }
    // 글자가 같은 다른 것(가수 하루와 식당 하루, 건대의 하루와 진주의 하루)은 합쳐 세지 않고, 그쪽 결과로 갈 수 있게 한다
    const go = (k, text, cls) => { const b = make('button', text, cls); b.type = 'button'; b.dataset.act = 'sense'; b.dataset.sense = whichOf(k); return b; }, shops = kin.filter((k) => k.city);
    kin.filter((k) => !k.city).forEach((k) => { const p = make('p', '', 'found-kin'); p.append(make('span', `${kindName(k.kind)} 질문에서도 AI ${k.ais.length}곳의 답변에 같은 이름이 나왔어요`), ' ', go(k, `${kindName(k.kind)} 결과 보기`, 'link')); card.append(p); });
    // 영어로 적은 이름이 우리말로는 다른 것일 때: 야키토리 가게 Naruto 와 만화 나루토
    if (sure && d.twin) { const p = make('p', '', 'found-kin'), b = make('button', `${kindName(d.twin.kind)} 결과 보기`, 'link'); b.type = 'button'; b.dataset.pick = d.twin.name; p.append(make('span', `${kindName(d.twin.kind)} ‘${d.twin.name}’도 AI ${d.twin.spots}곳의 답변에 나왔어요`), ' ', b); card.append(p); }
    if (shops.length) {
      const p = make('div', '', 'found-kin'), row = make('div', '', 'places'), chip = (k) => go(k, `${k.place} AI ${k.ais.length}곳`, 'plain'), rest = shops.slice(PLACES), more = make('button', `외 ${rest.length}개 지역 보기`, 'link'), kinds = [...new Set(shops.map((k) => k.kind))].map(kindName).reduce((a, b) => `${a}${batchim(a) ? '과' : '와'} ${b}`);
      more.type = 'button'; more.onclick = () => { const list = rest.map(chip); more.replaceWith(...list); list[0].focus({ preventScroll: true }); };
      row.append(...shops.slice(0, PLACES).map(chip), ...(rest.length ? [more] : []));
      p.append(make('p', d.city ? '다른 지역 질문에도 같은 이름이 나왔어요' : `${kinds} 질문에도 같은 이름이 나왔어요`), row); card.append(p);
    }
    box.replaceChildren(card); fill(box); gather([...card.querySelectorAll('[data-later]')]);
  };

  // 숨은 것 한 칸
  const LOP = 3; // 귀가 처진 TV(art.js 의 EARS). 귀가 선 것은 칸 위로 잘린다
  const spot = (name, kind) => {
    const b = make('button', '', 'spot'); b.type = 'button'; b.dataset.pick = name;
    const art = make('span', '', 'spot-art'); art.dataset.kind = kind; paint(art, thing(kind, LOP));
    b.append(art, make('span', name, 'spot-name'), make('span', kind, 'spot-kind'));
    return b;
  };

  const whichOf = (k) => (k.city ? `${k.kind}@${k.city}` : k.kind); // 어느 것인지 적는 말(db.js 의 senseOf 가 읽는다)
  const kindName = (kind) => window.KINDS[kind]?.tab ?? (window.KINDS[kind] ? kind : '다른');
  // 글자가 같은 다른 것도 나왔을 때 제목에 붙이는 말: 만화 킹덤, 건대 맛집 하루
  const TELLS = ['책', '영화', '음악', '게임', '만화', '방송', '카페', '맛집'], tagOf = (d) => (d.kin?.length && TELLS.includes(d.kind) ? [d.place, d.kind].filter(Boolean).join(' ') : '');
  // 이름을 가리고 말할 때: 네 글자 카페
  const lettersText = (n) => (NUM[n] ? `${NUM[n]} 글자` : `${n}글자`);
  const sizeOf = (d) => `${lettersText(window.Secret.lettersOf(d.name).length)} ${window.KINDS[d.kind]?.word ?? '이름'}`;

  return { ORDER, aiName, saysOf, askedAt, toQuestion, pet, crewOf, sizeOf, lettersText, batchim, eun, eul, iga, ieyo, count, hid, stateText, passing, lines, whichOf, tagOf, kindName, foundText, dateText, fromText, certBody, certNo, certificate, caught, spot };
})();
