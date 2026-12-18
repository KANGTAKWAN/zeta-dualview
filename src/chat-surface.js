// =====================================================================
// chat-surface.js — '대사와 입력창이 실제로 있는 문서' 위에서 하는 일.
//   1) 인용 고르기: 클릭한 대사 문단을 찾아 콜백으로 넘긴다
//   2) 입력창 채우기
//
// 실제 제타에서는 frame.pingpong.ai iframe 안에서 쓰이고,
// 대화 iframe이 없는 페이지(테스트 페이지 등)에서는 칸 자신의 문서에서 쓰인다.
// 어느 문서에서 돌든 같은 코드라서, 이 클래스는 '메시지 주고받기'를 전혀 모른다.
//
// 왜 드래그 선택이 아니라 클릭인가?
//   제타는 메시지를 옆으로 미는 동작(스와이프)에 기능이 걸려 있어서,
//   드래그하면 그 기능이 실행돼 대화가 새로고침됐다. (v0.1에서 실제로 겪음)
// =====================================================================

// 인용 모드에서 제타에 전달하지 않을 이벤트들 (스와이프, 탭, 클릭 모두)
const ZD_BLOCKED_EVENTS = [
  'pointerdown', 'pointerup', 'pointermove', 'mousedown', 'mouseup',
  'touchstart', 'touchmove', 'touchend', 'click', 'dblclick', 'contextmenu',
];

class ChatSurface {
  constructor(config) {
    this.config = config;
    this.picking = false;
    this.onPicked = null;     // 대사를 골랐을 때 부를 함수
    this.onStopped = null;    // 모드가 꺼졌을 때 부를 함수
    this.hovered = null;
    this.savedOutline = '';

    // removeEventListener로 떼려면 '같은 함수'여야 해서 미리 묶어 둔다
    this.blockEvent = this.blockEvent.bind(this);
    this.onHover = this.onHover.bind(this);
    this.onKey = this.onKey.bind(this);
  }

  // ---- 인용 고르기 --------------------------------------------------------
  startPicking(onPicked, onStopped) {
    if (this.picking) return;
    this.picking = true;
    this.onPicked = onPicked;
    this.onStopped = onStopped;
    // 세 번째 인자 true = '캡처 단계'. 제타(React)보다 먼저 이벤트를 받는다.
    ZD_BLOCKED_EVENTS.forEach((type) => window.addEventListener(type, this.blockEvent, true));
    window.addEventListener('mouseover', this.onHover, true);
    window.addEventListener('keydown', this.onKey, true);
    ZdUi.toast('반대편으로 보낼 대사를 클릭하세요');
  }

  stopPicking() {
    if (!this.picking) return;
    this.picking = false;
    ZD_BLOCKED_EVENTS.forEach((type) => window.removeEventListener(type, this.blockEvent, true));
    window.removeEventListener('mouseover', this.onHover, true);
    window.removeEventListener('keydown', this.onKey, true);
    this.setHovered(null);
    if (this.onStopped) this.onStopped();
  }

  /** 인용 모드 동안 들어오는 마우스/터치 이벤트를 가로챈다 */
  blockEvent(e) {
    if (e.composedPath().some((n) => n.classList?.contains('zd-host'))) return; // 우리 버튼은 정상 동작
    e.preventDefault();
    e.stopImmediatePropagation(); // 제타의 스와이프·클릭 기능까지 이벤트가 가지 않는다

    if (e.type !== 'click') return;
    const block = this.pickBlockAt(e.clientX, e.clientY);
    if (!block) {
      ZdUi.toast('대사를 찾지 못했어요. 대사 글자 위를 클릭해 보세요');
      zdLog('클릭 위치에서 대사를 못 찾음', document.elementsFromPoint(e.clientX, e.clientY));
      return; // 모드는 유지해서 다시 고를 수 있게
    }
    const text = block.innerText.trim();
    zdLog('고름:', text);
    this.onPicked(text);
    this.stopPicking();
  }

  onHover(e) {
    this.setHovered(this.pickBlockAt(e.clientX, e.clientY));
  }

  onKey(e) {
    if (e.key === 'Escape') this.stopPicking();
  }

  /**
   * 마우스 위치에 겹쳐 있는 요소들을 '위에서 아래로' 훑으며 대사 문단을 찾는다.
   * 제타는 스와이프를 받으려고 대사 위에 투명한 층을 덮어 둘 수 있어서,
   * 맨 위 요소(e.target)만 보면 대사가 아니라 그 층이 잡힌다.
   * 언리얼로 치면 LineTrace 대신 MultiLineTrace를 쓰는 것.
   */
  pickBlockAt(x, y) {
    for (const el of document.elementsFromPoint(x, y)) {
      if (el.classList.contains('zd-host')) continue;
      if (!this.hasOwnText(el)) continue; // 글자를 '직접' 품은 요소만 후보
      const block = this.findBlock(el);
      if (!block) continue;
      const length = block.innerText.trim().length;
      if (length > 0 && length <= this.config.maxQuoteLength) return block;
    }
    return null;
  }

  /** 자식 중에 비어 있지 않은 '글자 노드'가 있는가 */
  hasOwnText(el) {
    for (const node of el.childNodes) {
      if (node.nodeType === Node.TEXT_NODE && node.data.trim()) return true;
    }
    return false;
  }

  /** 위로 올라가며 '문단 단위' 요소를 찾는다 (글자 조각 span이 아니라) */
  findBlock(el) {
    while (el && el !== document.body) {
      if (getComputedStyle(el).display !== 'inline' && el.innerText.trim()) return el;
      el = el.parentElement;
    }
    return null;
  }

  /** 마우스를 올린 문단에 보라색 테두리 */
  setHovered(el) {
    if (this.hovered === el) return;
    if (this.hovered) this.hovered.style.outline = this.savedOutline;
    this.hovered = el;
    if (el) {
      this.savedOutline = el.style.outline;
      el.style.outline = '2px solid #7c5cff';
    }
  }

  // ---- 입력창 채우기 ------------------------------------------------------
  /**
   * 채팅 입력창 찾기. 보이는 후보 중 화면 맨 아래에 있는 것.
   * (검색창처럼 다른 입력칸이 있어도, 채팅 입력창은 보통 맨 아래에 있다)
   */
  findInput() {
    let best = null;
    let bestBottom = -Infinity;
    for (const selector of this.config.inputSelectors) {
      for (const el of document.querySelectorAll(selector)) {
        if (el.offsetParent === null || el.disabled || el.readOnly) continue;
        const bottom = el.getBoundingClientRect().bottom;
        if (bottom > bestBottom) { best = el; bestBottom = bottom; }
      }
    }
    zdLog('입력창:', best);
    return best;
  }

  fillInput(text) {
    const quote = this.config.quoteTemplate.replace('{text}', text);
    const box = this.findInput();
    if (!box) {
      ZdUi.toast('입력창을 찾지 못했어요');
      return false;
    }

    if (box.tagName === 'TEXTAREA' || box.tagName === 'INPUT') {
      // React 입력창: value만 바꾸면 React가 모른다.
      // 브라우저 원본 setter로 값을 넣고 input 이벤트를 직접 발생시켜 알려 준다.
      const proto = box.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
      const setter = Object.getOwnPropertyDescriptor(proto, 'value').set;
      setter.call(box, box.value ? `${box.value}\n${quote}` : quote); // 쓰던 글이 있으면 뒤에 이어 붙임
      box.dispatchEvent(new Event('input', { bubbles: true }));
    } else {
      // contenteditable 입력창: 커서를 끝으로 옮기고 '타이핑한 것처럼' 넣는다
      box.focus();
      const range = document.createRange();
      range.selectNodeContents(box);
      range.collapse(false);
      const sel = window.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
      document.execCommand('insertText', false, (box.textContent ? '\n' : '') + quote);
    }
    box.focus();
    ZdUi.toast('인용이 들어왔어요. 확인 후 전송하세요');
    return true;
  }
}
