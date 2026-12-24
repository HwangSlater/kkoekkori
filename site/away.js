// 첫 페이지가 아닌 곳에서 이름을 찾는 칸. 첫 페이지로 가서 찾는다. 이름은 서버로 가지 않게 # 뒤에 둔다. 카페 쪽이나 종로 쪽처럼 종류와 지역이 정해진 칸(data-sense)은 그것도 함께 넘긴다
(() => {
  const { $, $$, again, to, wrong } = window.Shell;
  $$('.ask[data-away]').forEach((f) => {
    const box = $('input[name=q]', f), hint = $('.hint', f);
    f.addEventListener('submit', (e) => {
      e.preventDefault();
      const v = box.value.trim().normalize('NFC'), no = wrong(v);
      if (!no) { location.href = to(`./#${encodeURIComponent(v)}${f.dataset.sense ? `&in=${encodeURIComponent(f.dataset.sense)}` : ''}`); return; }
      hint.textContent = no; box.setAttribute('aria-invalid', 'true'); again(f, 'nudge'); box.focus();
    });
    box.addEventListener('input', () => { if (box.hasAttribute('aria-invalid')) { box.removeAttribute('aria-invalid'); hint.textContent = ''; } });
  });
})();
