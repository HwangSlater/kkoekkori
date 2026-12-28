// 「아직 안 들킨 섬」 구역(섬, 산, 밴드, 영화). 위키백과에는 문서가 있는데 받은 답에는 한 번도 안 적힌 이름을 수풀 뒤에 세워 둔다. 이름과 수는 fetch_wiki.mjs 가 만든 wiki.json 에서 온다
import { html } from './news_page.mjs';

const WORDS = { 섬: '섬', 산: '산', 음악: '밴드', 영화: '로맨스 영화' }, FEW = 4; // 실을 이름이 이보다 적으면 구역을 넣지 않는다

/** to: 이름을 누르면 갈 곳(이름별 쪽이 있으면 그 쪽) */
export const unseen = (kind, group, to) => {
  if (!group || group.hidden.length < FEW) return ''; const n = (x) => x.toLocaleString('ko-KR');
  return `<section class="unseen">
      <h2>아직 안 들킨 ${WORDS[kind]}</h2>
      <p>위키백과에 문서가 있는 ${group.word} 이름 ${n(group.total)}개 중 AI 6곳이 추천한 이름은 <b>${n(group.found)}개</b>예요.</p>
      <p>아래 이름은 최근 ${group.span > 1 ? `${group.span}주` : '한 주'} 답변에 한 번도 안 나왔어요.</p>
      <ul>${group.hidden.map((name) => `<li><a href="${to(name)}"><i data-prop="bush" aria-hidden="true"></i><b>${html(name)}</b></a></li>`).join('')}</ul>
      <p class="unseen-go"><a class="solid" href="./?bush=${encodeURIComponent(kind)}"><i data-icon="search"></i>${WORDS[kind]} 수풀 들춰 보기</a></p>
    </section>`;
};
