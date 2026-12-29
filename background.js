// Mở Side Panel khi bấm vào icon extension trên thanh công cụ Chrome
chrome.sidePanel
  .setPanelBehavior({ openPanelOnActionClick: true })
  .catch((err) => console.error("[TNC ERP Helper] setPanelBehavior error:", err));

// Hỗ trợ relay hoặc kiểm tra tab hiện tại nếu cần
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type === "GET_ACTIVE_TAB") {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      sendResponse({ tab: tabs[0] || null });
    });
    return true;
  }
});
