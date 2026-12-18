// =====================================================================
// config.js — 바뀔 수 있는 값은 전부 여기 모아 둔다.
//   제타 화면 구조가 바뀌거나, 면접에서 "이거 바꿔 보세요"라고 하면
//   대부분 이 파일만 고치면 된다.
// =====================================================================

const ZD_CONFIG = {
  // 제타 페이지 주소, 그리고 제타가 대화 화면을 그리는 iframe의 주소.
  // (2026-12-18 실제 확인: 대사·입력창은 zeta-ai.io가 아니라 frame.pingpong.ai iframe 안에 있다)
  zetaOrigin: 'https://zeta-ai.io',
  sceneOrigin: 'https://frame.pingpong.ai',
  sceneFrameSelector: 'iframe[name^="zeta-scene"]',

  // 오른쪽 화면이 처음 열 주소. 여기서 유저가 제타 화면 그대로 두 번째 방을 고른다.
  secondPaneUrl: '/ko',

  // 왼쪽 화면 너비(%). 오른쪽은 나머지.
  leftWidthPercent: 50,

  // 입력창 후보. 보이는 후보 중 화면 맨 아래에 있는 것을 쓴다.
  inputSelectors: ['textarea', '[contenteditable="true"]'],

  // 인용문 모양. {text} 자리에 고른 대사가 들어간다.
  quoteTemplate: '"{text}"',

  // 한 번에 인용할 수 있는 최대 글자 수.
  // 빈 곳을 클릭해 대화 전체 같은 큰 영역이 잡히는 실수를 막는다.
  maxQuoteLength: 1000,

  // 분할 화면 iframe 이름표. 우리 칸인지 구별하는 데 쓴다.
  paneNamePrefix: 'zd-pane-',

  // 프레임끼리 주고받는 메시지 종류
  msg: {
    quote: 'zd-quote',          // 대화 → 칸 → 셸 : "이 대사를 반대편으로 보내 줘"
    fill: 'zd-fill',            // 셸 → 칸 → 대화 : "이 글을 입력창에 넣어 줘"
    pick: 'zd-pick',            // 칸 → 대화 : "인용 고르기 모드 켜/꺼"
    pickState: 'zd-pick-state', // 대화 → 칸 : "모드가 꺼졌어" (버튼 글자 되돌리기용)
  },
};
