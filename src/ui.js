// =====================================================================
// ui.js — 화면에 띄우는 작은 부품들 (버튼, 알림)
//   Shadow DOM 안에 그려서 제타의 CSS와 서로 섞이지 않게 한다.
// =====================================================================

const ZdUi = {
  /**
   * 화면에 고정된 버튼 하나를 만든다.
   * @returns {{ host: HTMLElement, button: HTMLButtonElement }}
   */
  createFloatingButton(label, styleText) {
    const host = document.createElement('div');
    host.className = 'zd-host';
    const shadow = host.attachShadow({ mode: 'open' });
    shadow.innerHTML = `
      <style>
        button {
          position: fixed; z-index: 2147483647; ${styleText}
          padding: 8px 14px; border-radius: 999px; cursor: pointer;
          font: 600 13px system-ui, -apple-system, 'Apple SD Gothic Neo', sans-serif;
          color: #fff; background: #7c5cff; border: 0;
          box-shadow: 0 4px 14px rgba(0, 0, 0, .35);
        }
        button:hover { background: #6a48f5; }
      </style>
      <button type="button"></button>`;
    const button = shadow.querySelector('button');
    button.textContent = label;
    document.body.appendChild(host);
    return { host, button };
  },

  /** 잠깐 떴다 사라지는 알림 */
  toast(message) {
    const { host, button } = this.createFloatingButton(
      message,
      'left: 50%; bottom: 96px; transform: translateX(-50%); background: #2a2342; pointer-events: none;'
    );
    button.style.background = '#2a2342';
    setTimeout(() => host.remove(), 1800);
  },
};

/** F12 → Console 탭에서 [듀얼뷰]로 검색하면 흐름을 따라갈 수 있다 (언리얼의 UE_LOG 같은 것) */
function zdLog(...args) {
  console.log('[듀얼뷰]', `(${window === window.top ? '바깥' : window.name})`, ...args);
}
