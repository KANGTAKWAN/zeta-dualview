// =====================================================================
// scene-bridge.js — 제타의 대화 iframe(frame.pingpong.ai) 안에서 도는 코드.
//
// 대사와 입력창이 실제로 있는 곳이라, ChatSurface로 고르기·채우기를 한다.
// 평소에는 아무것도 하지 않고, 바깥 칸이 "고르기 모드 켜"라고 할 때만 움직인다.
// 그래서 분할 화면을 쓰지 않는 평소 제타에는 영향이 없다.
// =====================================================================

class SceneBridge {
  constructor(config) {
    this.config = config;
    this.surface = new ChatSurface(config);
  }

  start() {
    window.addEventListener('message', (e) => this.onMessage(e));
  }

  onMessage(e) {
    // 바로 바깥의 제타 페이지가 보낸 것만 받는다
    if (e.source !== window.parent || e.origin !== this.config.zetaOrigin) return;
    const { msg } = this.config;

    if (e.data?.type === msg.pick) {
      if (e.data.on) {
        this.surface.startPicking(
          (text) => this.reply({ type: msg.quote, text }),          // 고른 대사를 바깥으로
          () => this.reply({ type: msg.pickState, on: false }),     // 모드가 꺼졌다고 알림
        );
      } else {
        this.surface.stopPicking();
      }
    }

    if (e.data?.type === msg.fill) {
      zdLog('대화 iframe에서 받음:', e.data.text);
      this.surface.fillInput(e.data.text);
    }
  }

  reply(data) {
    window.parent.postMessage(data, this.config.zetaOrigin);
  }
}
