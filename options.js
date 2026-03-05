// 저장된 키 불러오기
document.addEventListener('DOMContentLoaded', () => {
    chrome.storage.local.get(['geminiApiKey'], (result) => {
      if (result.geminiApiKey) {
        document.getElementById('apiKey').value = result.geminiApiKey;
      }
    });
});
  
// 저장 버튼 클릭 이벤트
document.getElementById('save').addEventListener('click', () => {
    const apiKey = document.getElementById('apiKey').value.trim();
    
    chrome.storage.local.set({ geminiApiKey: apiKey }, () => {
        const status = document.getElementById('status');
        status.textContent = 'API 키가 성공적으로 저장되었습니다.';
        status.style.color = '#28a745';
        
        setTimeout(() => {
        status.textContent = '';
        }, 3000);
    });
});
