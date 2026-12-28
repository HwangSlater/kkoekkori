// 느린 인터넷에서 화면이 먼저 보이고 나머지 스크립트가 아직 오는 중일 때, 누른 찾기와 수풀 들추기를 잊지 않게 받아 둔다. app.js 가 준비되면 이어서 한다
window.Early = (() => {
  let form = null, pressed = null, ready = false;
  const hold = (e) => { e.preventDefault(); form = e.target; const hint = form.querySelector('.hint'); if (hint && form.elements.q.value.trim()) hint.textContent = '조금만 기다려 주세요. 곧 찾아 드릴게요'; };
  const press = (e) => { pressed = e.target.closest('[data-rustle], [data-ask]') ?? pressed; };
  document.addEventListener('submit', hold); document.addEventListener('click', press);
  return { done: () => { if (ready) return; ready = true; document.removeEventListener('submit', hold); document.removeEventListener('click', press); if (form) form.requestSubmit(); else pressed?.click(); } };
})();
