document.addEventListener('click', async (e) => {
  // Alt+Click(Mac: Option+Click) 감지 (기존 기능 유지)
  if (!e.altKey) return;

  const target = e.target;
  let textToTranslate = target.innerText || target.textContent;
  
  if (!textToTranslate || textToTranslate.trim().length === 0) return;
  textToTranslate = textToTranslate.trim();

  e.preventDefault();
  e.stopPropagation();

  if (target.nextElementSibling && target.nextElementSibling.classList.contains('gemini-translation-box')) {
      return; 
  }

  const translationBox = document.createElement('div');
  translationBox.className = 'gemini-translation-box gemini-loading';
  translationBox.innerText = '번역 중...⏳';
  
  if (target.parentNode) {
    target.parentNode.insertBefore(translationBox, target.nextSibling);
  }

  processTranslation(textToTranslate, translationBox);
}, true);

// 번역 처리를 담당하는 공통 함수
async function processTranslation(textToTranslate, uiBoxElement) {
  try {
    const response = await chrome.runtime.sendMessage({
      action: 'translate',
      text: textToTranslate
    });

    uiBoxElement.classList.remove('gemini-loading');

    if (response.error) {
      uiBoxElement.classList.add('gemini-error');
      uiBoxElement.innerText = `❌ ${response.error}`;
    } else {
      uiBoxElement.innerText = response.translation;
    }
  } catch (error) {
    uiBoxElement.classList.remove('gemini-loading');
    uiBoxElement.classList.add('gemini-error');
    uiBoxElement.innerText = `❌ 확장 프로그램 오류: ${error.message}`;
  }
}

// 팝업으로부터 메시지 수신 (페이지 전체 자동 번역)
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'translate_page_all') {
    startFullPageTranslation();
    sendResponse({ status: "started" });
  }
});

async function startFullPageTranslation() {
  // 번역할 가치가 있는 텍스트 블록 태그들을 모두 찾음
  const tags = 'p, h1, h2, h3, h4, h5, h6, li';
  const elements = document.querySelectorAll(tags);
  
  const targetElements = [];

  elements.forEach(el => {
    // 자식 엘리먼트 제외 (중복 방지, 예: ul 전체 번역 vs 개별 li 번역) - 가장 깊은 노드에만 적용되도록 간단한 휴리스틱 적용
    // 번역 박스가 이미 있거나, 내부에 또 다른 블록 요소가 있으면 건너뜀 (단순 텍스트 위주로 처리)
    if (el.nextElementSibling && el.nextElementSibling.classList.contains('gemini-translation-box')) return;
    if (el.querySelector(tags)) return; // 하위에 또 p, h, li 가 있으면(부모 컨테이너 역할이면) 무시

    const text = el.innerText || el.textContent;
    // 너무 짧은 텍스트(공백 제거 후 10자 미만)나 숫자/특수문자만 있는 거는 건너뜀 (보통 한 단어짜리 메뉴 등)
    if (text && text.trim().length > 10) {
      targetElements.push({ element: el, text: text.trim() });
    }
  });

  // 먼저 모든 번역 대상자 아래에 로딩 UI부터 쫙 깔아줌 (사용자가 인지하도록)
  const jobs = [];
  targetElements.forEach(item => {
    const box = document.createElement('div');
    box.className = 'gemini-translation-box gemini-loading';
    box.innerText = '번역 대기 중...⏳';
    item.element.parentNode.insertBefore(box, item.element.nextSibling);
    
    // 할 일 큐에 담기
    jobs.push({ text: item.text, box: box });
  });

  // API 쿼터(Rate Limit) 보호 및 리소스 낭비를 막기 위해 순차적 하나씩(동기적으로) 번역!
  // 살짝(0.2초) 쉬면서 진행
  for (let i = 0; i < jobs.length; i++) {
    jobs[i].box.innerText = '번역 진행 중...🔄';
    await processTranslation(jobs[i].text, jobs[i].box);
    // 연달아 너무 쏘면 API 429 에러 뜰 수 있으므로 200ms 대기
    await new Promise(r => setTimeout(r, 200)); 
  }
}
