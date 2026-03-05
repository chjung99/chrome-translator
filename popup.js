document.addEventListener('DOMContentLoaded', () => {

  // Options 페이지 열기 링크 이벤트
  document.getElementById('openOptions').addEventListener('click', (e) => {
    e.preventDefault();
    if (chrome.runtime.openOptionsPage) {
      chrome.runtime.openOptionsPage();
    } else {
      window.open(chrome.runtime.getURL('options.html'));
    }
  });

  // 전체 번역 버튼 클릭 이벤트
  document.getElementById('translateAllBtn').addEventListener('click', async () => {
    const btn = document.getElementById('translateAllBtn');
    const status = document.getElementById('status');
    
    // 현재 활성화된 탭 가져오기
    chrome.tabs.query({active: true, currentWindow: true}, (tabs) => {
      const activeTab = tabs[0];
      
      // 특수 페이지(chrome:// 등) 방어 (권한에 따라 url이 undefined일 수 있으므로 방어 코드 추가)
      if (!activeTab.url || activeTab.url.startsWith('chrome://') || activeTab.url.startsWith('edge://')) {
        status.textContent = '새로고침이 필요하거나 실행 불가능한 페이지입니다.';
        status.style.color = '#cb2431';
        return;
      }

      btn.disabled = true;
      btn.textContent = '번역 시작됨...';
      status.textContent = '페이지 내 스크립트 실행 중...';

      // content.js 로 "전체 번역 시작" 메시지 보내기
      chrome.tabs.sendMessage(activeTab.id, { action: 'translate_page_all' }, (response) => {
        if (chrome.runtime.lastError) {
          status.textContent = '새로고침 후 다시 시도해주세요.';
          status.style.color = '#cb2431';
          btn.disabled = false;
          btn.textContent = '이 페이지 전체 번역하기';
        } else {
          status.textContent = '요청 완료! 페이지를 확인하세요.';
          setTimeout(() => { window.close(); }, 2000); // 2초 뒤 팝업 자동으로 닫기
        }
      });
    });
  });

});
