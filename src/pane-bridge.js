// =====================================================================
// pane-bridge.js — 분할 화면의 각 칸(zeta-ai.io iframe) 안에서 도는 코드.
//
// 제타 칸 안에는 대화 iframe(frame.pingpong.ai)이 또 들어 있다.
//
//   셸(바깥) ── 칸(zeta-ai.io) ── 대화 iframe(frame.pingpong.ai)
//                 ▲ 여기                ▲ 대사·입력창은 여기
//
// 그래서 칸은 '중계소' 역할을 한다.
//   - [인용 고르기] 버튼을 띄우고, 누르면 대화 iframe에 "고르기 모드 켜" 전달
//   - 대화 iframe이 고른 대사 → 셸로 올려 보냄
//   - 셸이 보낸 인용문 → 대화 iframe으로 내려 보냄
// 대화 iframe이 없는 페이지에서는 칸이 직접 ChatSurface로 처리한다. (테스트 페이지 등)
// =====================================================================

class PaneBridge {
  constructor(config) {
    this.config = config;
    this.picking = false;
    this.local = new ChatSurface(config); // 대화 iframe이 없을 때만 사용
  }

  start() {
    const { button } = ZdUi.createFloatingButton('❝ 인용 고르기', 'right: 12px; top: 64px;');
    this.button = button;
    button.addEventListener('click', () => this.setPicking(!this.picking));
    window.addEventListener('message', (e) => this.onMessage(e));
  }

  /** 지금 칸에 있는 대화 iframe (없으면 null) */
  sceneWindow() {
    const frame = document.querySelector(this.config.sceneFrameSelector);
    return frame ? frame.contentWindow : null;
  }

  setPicking(on) {
    this.picking = on;
    this.button.textContent = on ? '✕ 고르기 취소' : '❝ 인용 고르기';

    const scene = this.sceneWindow();
    if (scene) {
      zdLog('대화 iframe에 고르기 모드', on ? '켜기' : '끄기');
      scene.postMessage({ type: this.config.msg.pick, on }, this.config.sceneOrigin);
    } else if (on) {
      this.local.startPicking((text) => this.sendUp(text), () => this.setPickingLabel(false));
    } else {
      this.local.stopPicking();
    }
  }

  /** 모드가 꺼졌다는 소식만 반영 (다시 끄라고 명령하지 않음) */
  setPickingLabel(on) {
    this.picking = on;
    this.button.textContent = on ? '✕ 고르기 취소' : '❝ 인용 고르기';
  }

  /** 고른 대사를 셸로 */
  sendUp(text) {
    zdLog('셸로 보냄:', text);
    window.parent.postMessage({ type: this.config.msg.quote, text }, this.config.zetaOrigin);
  }

  onMessage(e) {
    const { msg, zetaOrigin, sceneOrigin } = this.config;
    const type = e.data?.type;

    // 1) 셸이 보낸 인용문 → 대화 iframe으로 (없으면 직접 채움)
    if (e.source === window.parent && e.origin === zetaOrigin && type === msg.fill) {
      const scene = this.sceneWindow();
      zdLog('셸에서 받음:', e.data.text, scene ? '→ 대화 iframe으로' : '→ 직접 채움');
      if (scene) scene.postMessage({ type: msg.fill, text: e.data.text }, sceneOrigin);
      else this.local.fillInput(e.data.text);
      return;
    }

    // 2) 대화 iframe이 보낸 소식
    if (e.source === this.sceneWindow() && e.origin === sceneOrigin) {
      if (type === msg.quote) this.sendUp(e.data.text);
      if (type === msg.pickState) this.setPickingLabel(e.data.on);
    }
  }
}
