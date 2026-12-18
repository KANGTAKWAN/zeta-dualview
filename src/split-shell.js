// =====================================================================
// split-shell.js — 맨 바깥 페이지(셸)에서 도는 코드.
//
// 역할 1. 분할 화면 열고 닫기
//   원래 제타 화면 위에 덮개를 씌우고, 그 안에 iframe 두 개를 좌우로 놓는다.
//     ┌──────── 셸(원래 탭) ────────┐
//     │ [왼쪽 iframe] [오른쪽 iframe] │
//     └─────────────────────────────┘
//   두 칸을 모두 iframe으로 만든 이유:
//   각 칸이 자기만의 '화면 너비'를 가져서, 제타가 반쪽 크기에 맞게 스스로 레이아웃을 바꾼다.
//   (원래 페이지를 억지로 줄이면 제타 화면이 깨질 수 있다)
//
// 역할 2. 우체국
//   왼쪽 칸이 보낸 인용문은 오른쪽으로, 오른쪽 칸이 보낸 건 왼쪽으로 전달한다.
// =====================================================================

class SplitShell {
  constructor(config) {
    this.config = config;
    this.overlay = null;  // 분할 화면 덮개 (열려 있을 때만 존재)
    this.left = null;     // 왼쪽 iframe
    this.right = null;    // 오른쪽 iframe
  }

  start() {
    const { button } = ZdUi.createFloatingButton('⧉ 듀얼뷰', 'left: 16px; bottom: 16px;');
    this.toggleButton = button;
    button.addEventListener('click', () => (this.overlay ? this.close() : this.open()));

    window.addEventListener('message', (e) => this.onMessage(e));
  }

  open() {
    const { leftWidthPercent, secondPaneUrl, paneNamePrefix } = this.config;

    this.overlay = document.createElement('div');
    this.overlay.style.cssText =
      'position: fixed; inset: 0; z-index: 2147483646; display: flex; background: #000;';

    // 왼쪽 = 지금 보던 채팅방, 오른쪽 = 방 고르기 화면
    this.left = this.createPane(location.href, paneNamePrefix + 'left', leftWidthPercent);
    this.right = this.createPane(secondPaneUrl, paneNamePrefix + 'right', 100 - leftWidthPercent);
    this.right.style.borderLeft = '2px solid #7c5cff'; // 가운데 경계선

    this.overlay.append(this.left, this.right);
    document.body.appendChild(this.overlay);
    document.documentElement.style.overflow = 'hidden'; // 뒤쪽 원래 페이지 스크롤 막기

    // 버튼의 z-index가 덮개보다 1 높아서 덮개 위에 그대로 보인다
    this.toggleButton.textContent = '✕ 분할 닫기';
  }

  createPane(src, name, widthPercent) {
    const frame = document.createElement('iframe');
    frame.src = src;
    frame.name = name; // 칸 안의 스크립트는 window.name으로 자기가 왼쪽/오른쪽 칸인 걸 안다
    frame.style.cssText = `width: ${widthPercent}%; height: 100%; border: 0; background: #fff;`;
    return frame;
  }

  close() {
    // 왼쪽 칸에서 다른 방으로 이동했다면, 닫을 때 그 방으로 돌아간다.
    let leftUrl = null;
    try { leftUrl = this.left.contentWindow.location.href; } catch (_) { /* 다른 사이트로 나갔으면 못 읽음 */ }

    this.overlay.remove();
    this.overlay = this.left = this.right = null;
    document.documentElement.style.overflow = '';
    this.toggleButton.textContent = '⧉ 듀얼뷰';

    if (leftUrl && leftUrl !== location.href) location.href = leftUrl;
  }

  // ---- 우체국 ---------------------------------------------------------
  onMessage(e) {
    if (e.origin !== location.origin) return;                 // 제타가 아닌 곳에서 온 건 무시
    if (!this.overlay || e.data?.type !== this.config.msg.quote) return;

    // 보낸 칸의 반대편을 찾는다
    let target = null;
    if (e.source === this.left.contentWindow) target = this.right;
    else if (e.source === this.right.contentWindow) target = this.left;
    if (!target) { zdLog('보낸 칸을 알 수 없어 전달 못 함'); return; }

    zdLog('전달:', target === this.left ? '오른쪽 → 왼쪽' : '왼쪽 → 오른쪽');
    target.contentWindow.postMessage({ type: this.config.msg.fill, text: e.data.text }, location.origin);
  }
}
