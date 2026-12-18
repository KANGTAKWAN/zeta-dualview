// =====================================================================
// main.js — 진입점. "나는 어디서 실행되고 있나?"를 보고 역할을 정한다.
//
// manifest의 all_frames: true 때문에 이 스크립트는 모든 층에 똑같이 들어간다.
//
//   셸(원래 탭) ─┬─ 왼쪽 칸 (zeta-ai.io) ── 대화 iframe (frame.pingpong.ai)
//                └─ 오른쪽 칸 (zeta-ai.io) ── 대화 iframe (frame.pingpong.ai)
//
//   제타의 맨 바깥 페이지          → SplitShell  : 분할 열기/닫기 + 두 칸 사이 우체국
//   우리 칸 (이름이 'zd-pane-')    → PaneBridge  : 인용 버튼 + 셸과 대화 iframe 사이 중계
//   제타의 대화 iframe             → SceneBridge : 대사 고르기 + 입력창 채우기
//   그 외 (광고 등)                → 아무것도 안 함
// =====================================================================

(() => {
  if (window.__zetaDualView) return; // 같은 페이지에 두 번 붙지 않게
  window.__zetaDualView = true;

  const isZeta = location.origin === ZD_CONFIG.zetaOrigin;
  const isScene = location.origin === ZD_CONFIG.sceneOrigin;
  const isTop = window === window.top;
  const isOurPane = isZeta && !isTop
    && window.parent === window.top
    && window.name.startsWith(ZD_CONFIG.paneNamePrefix);

  if (isZeta && isTop) new SplitShell(ZD_CONFIG).start();
  else if (isOurPane) new PaneBridge(ZD_CONFIG).start();
  else if (isScene) new SceneBridge(ZD_CONFIG).start();
})();
