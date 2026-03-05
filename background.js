chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'translate') {
    handleTranslate(request.text).then(sendResponse);
    return true; // Indicates we will respond asynchronously
  }
});

async function handleTranslate(text) {
  try {
    const data = await chrome.storage.local.get(['geminiApiKey']);
    const apiKey = data.geminiApiKey;

    if (!apiKey) {
      return { error: 'Gemini API 키가 설정되지 않았습니다. 옵션 페이지에서 설정해주세요.' };
    }

    // 사용자가 요청한 Gemma 3 27B 모델 적용
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemma-3-27b-it:generateContent?key=${apiKey}`;
    
    // 단순한 시스템 프롬프트: 원문 손실 없이 자연스럽게 번역만 수행
    const prompt = `Translate the following text to Korean. Output ONLY the translated text, preserving paragraph structure if necessary. Do not add any conversational text or markdown blocks.\n\nText:\n${text}`;

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        contents: [{
          parts: [{ text: prompt }]
        }],
        generationConfig: {
          temperature: 0.3 // 예측 가능한 일관된 번역을 위함
        }
      })
    });

    if (!response.ok) {
      const errorData = await response.json();
      return { error: errorData.error?.message || 'API 요청 실패' };
    }

    const result = await response.json();
    const translation = result.candidates[0].content.parts[0].text;

    return { translation: translation.trim() };
  } catch (err) {
    return { error: `네트워크 또는 확장 프로그램 오류: ${err.message}` };
  }
}
