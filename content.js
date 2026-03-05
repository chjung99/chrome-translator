document.addEventListener('click', async (e) => {
  // Alt+Click(Mac: Option+Click) 감지
  if (!e.altKey) return;

  const target = e.target;
  let textToTranslate = target.innerText || target.textContent;
  
  // 텍스트가 없거나 공백만 있는 경우 무시
  if (!textToTranslate || textToTranslate.trim().length === 0) return;
  textToTranslate = textToTranslate.trim();

  // 기본 클릭 동작 방지 (링크 이동 등)
  e.preventDefault();
  e.stopPropagation();

  // 이미 번역 박스가 바로 아래에 있다면 중복 방지
  if (target.nextElementSibling && target.nextElementSibling.classList.contains('gemini-translation-box')) {
      return; 
  }

  // 로딩 박스 생성 및 삽입
  const translationBox = document.createElement('div');
  translationBox.className = 'gemini-translation-box gemini-loading';
  translationBox.innerText = '번역 중...⏳';
  
  // 클릭한 요소 바로 다음에 번역 박스 추가
  if (target.parentNode) {
    target.parentNode.insertBefore(translationBox, target.nextSibling);
  }

  try {
    // Background 스크립트로 번역 요청
    const response = await chrome.runtime.sendMessage({
      action: 'translate',
      text: textToTranslate
    });

    translationBox.classList.remove('gemini-loading');

    if (response.error) {
      translationBox.classList.add('gemini-error');
      translationBox.innerText = `❌ ${response.error}`;
    } else {
      translationBox.innerText = response.translation;
    }
  } catch (error) {
    translationBox.classList.remove('gemini-loading');
    translationBox.classList.add('gemini-error');
    translationBox.innerText = `❌ 확장 프로그램 오류 (새로고침이 필요할 수 있습니다): ${error.message}`;
  }
}, true); // useCapture: 가장 먼저 이벤트를 가로채기 위함
