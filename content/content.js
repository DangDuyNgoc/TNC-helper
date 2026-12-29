(() => {
  if (window.__TNC_ERP_CONTENT_LOADED__) return;
  window.__TNC_ERP_CONTENT_LOADED__ = true;

  const CHANNEL = "TNC_ERP_HELPER_BRIDGE";
  const pendingRequests = new Map();

  window.addEventListener("message", (event) => {
    if (event.source !== window) return;
    const msg = event.data;
    if (!msg || msg.channel !== CHANNEL || msg.direction !== "FROM_PAGE") return;

    const pending = pendingRequests.get(msg.requestId);
    if (pending) {
      clearTimeout(pending.timer);
      pendingRequests.delete(msg.requestId);
      pending.resolve(msg.payload);
    }
  });

  function callPageBridge(action, payload = {}, timeoutMs = 30000) {
    return new Promise((resolve, reject) => {
      const requestId = `req_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      const timer = setTimeout(() => {
        pendingRequests.delete(requestId);
        reject(new Error("Quá thời gian phản hồi từ trang ERP. Hãy thử tải lại trang (F5)."));
      }, timeoutMs);

      pendingRequests.set(requestId, { resolve, reject, timer });

      window.postMessage(
        {
          channel: CHANNEL,
          direction: "TO_PAGE",
          requestId,
          action,
          payload,
        },
        "*"
      );
    });
  }

  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (!message || !message.action) return;

    callPageBridge(message.action, message.payload)
      .then((result) => sendResponse({ ok: true, data: result }))
      .catch((err) => sendResponse({ ok: false, error: err.message || String(err) }));

    return true;
  });
})();
