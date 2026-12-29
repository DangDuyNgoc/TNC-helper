const STORAGE_KEY_PRESETS = "tnc_erp_ctkm_presets_v1";
const STORAGE_KEY_LAST_CLONE = "tnc_erp_ctkm_last_clone_v1";

const DEFAULT_PRESETS = [
  {
    id: "builtin_ctud_thang",
    name: "CTUD tháng (00:00–24:00 • NV chọn • Cộng dồn)",
    builtin: true,
    data: {
      header: {
        P15020310201_PROM_TYPE: { value: "K" },
        P15020310201_PROM_GROUP: { value: "CTUD_THANG" },
        P15020310201_HOUR_FROM: { value: "00:00" },
        P15020310201_HOUR_TO: { value: "24:00" },
        P15020310201_APPLY_MODE: { value: "M" },
        P15020310201_STACK_MODE: { value: "S" },
        P15020310201_PROM_BASED_TYPE: { value: "T" },
        P15020310201_PRIORITY: { value: "10" },
      },
      pdeRows: [],
      pitRows: [],
      pobRows: [],
    },
  },
  {
    id: "builtin_auto_donhang",
    name: "KM Tự động (00:00–24:00 • Tự động • Cộng dồn)",
    builtin: true,
    data: {
      header: {
        P15020310201_PROM_TYPE: { value: "K" },
        P15020310201_HOUR_FROM: { value: "00:00" },
        P15020310201_HOUR_TO: { value: "24:00" },
        P15020310201_APPLY_MODE: { value: "A" },
        P15020310201_STACK_MODE: { value: "S" },
        P15020310201_PROM_BASED_TYPE: { value: "T" },
        P15020310201_PRIORITY: { value: "10" },
      },
      pdeRows: [],
      pitRows: [],
      pobRows: [],
    },
  },
];

// DOM refs - Header
const statusDot = document.getElementById("statusDot");
const pageStatus = document.getElementById("pageStatus");
const btnRefreshStatus = document.getElementById("btnRefreshStatus");

// DOM refs - AI JSON
const aiJsonInput = document.getElementById("aiJsonInput");
const btnClearAi = document.getElementById("btnClearAi");
const btnParseAiJson = document.getElementById("btnParseAiJson");
const aiPreviewBox = document.getElementById("aiPreviewBox");
const aiPreviewTitle = document.getElementById("aiPreviewTitle");
const aiPreviewBadges = document.getElementById("aiPreviewBadges");
const aiPreviewDetails = document.getElementById("aiPreviewDetails");
const chkAutoLov = document.getElementById("chkAutoLov");
const aiPromNumberInput = document.getElementById("aiPromNumberInput");
const btnRollAiCode = document.getElementById("btnRollAiCode");
const btnAiAutoAll = document.getElementById("btnAiAutoAll");
const btnAiFillHeader = document.getElementById("btnAiFillHeader");
const btnAiFillDetails = document.getElementById("btnAiFillDetails");
const btnAiFillPit = document.getElementById("btnAiFillPit");
const manualLovBox = document.getElementById("manualLovBox");
const aiMessage = document.getElementById("aiMessage");

// DOM refs - CTKM Clone & Presets
const btnCaptureCtkm = document.getElementById("btnCaptureCtkm");
const capturedBox = document.getElementById("capturedBox");
const capturedSummaryTitle = document.getElementById("capturedSummaryTitle");
const capturedBadges = document.getElementById("capturedBadges");
const inputPromNumber = document.getElementById("inputPromNumber");
const inputPromName = document.getElementById("inputPromName");
const inputDateFrom = document.getElementById("inputDateFrom");
const inputDateTo = document.getElementById("inputDateTo");
const chkFillHeader = document.getElementById("chkFillHeader");
const chkFillPde = document.getElementById("chkFillPde");
const chkFillPob = document.getElementById("chkFillPob");
const btnFillStep1 = document.getElementById("btnFillStep1");
const btnFillPit = document.getElementById("btnFillPit");
const inputPresetName = document.getElementById("inputPresetName");
const btnSavePreset = document.getElementById("btnSavePreset");
const kmMessage = document.getElementById("kmMessage");
const presetList = document.getElementById("presetList");
const btnExportPresets = document.getElementById("btnExportPresets");
const btnImportPresets = document.getElementById("btnImportPresets");
const fileImportPresets = document.getElementById("fileImportPresets");

// DOM refs - Inspector
const btnInspect = document.getElementById("btnInspect");
const inspectMessage = document.getElementById("inspectMessage");
const inspectResultCard = document.getElementById("inspectResultCard");
const resultTitle = document.getElementById("resultTitle");
const resultMeta = document.getElementById("resultMeta");
const statsGrid = document.getElementById("statsGrid");
const itemsList = document.getElementById("itemsList");
const gridsBlock = document.getElementById("gridsBlock");
const gridsList = document.getElementById("gridsList");
const btnCopyJson = document.getElementById("btnCopyJson");
const btnDownloadJson = document.getElementById("btnDownloadJson");

let parsedAiData = null;
let activeCtkmData = null;
let userPresets = [];
let lastInspectData = null;

// ===================== TABS =====================

document.querySelectorAll(".tab").forEach((tabBtn) => {
  tabBtn.addEventListener("click", () => {
    const target = tabBtn.dataset.tab;
    document.querySelectorAll(".tab").forEach((b) => b.classList.remove("active"));
    document.querySelectorAll(".tab-panel").forEach((p) => p.classList.remove("active"));
    tabBtn.classList.add("active");
    document.getElementById(`panel-${target}`).classList.add("active");
  });
});

// ===================== TAB BRIDGE =====================

async function getActiveTab() {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  return tabs[0] || null;
}

async function sendToActiveErpTab(action, payload = {}) {
  const tab = await getActiveTab();
  if (!tab || !tab.id) throw new Error("Không tìm thấy tab đang mở.");
  if (!tab.url || !tab.url.startsWith("https://tnc.erp100.vn/")) {
    throw new Error("Tab hiện tại không phải trang tnc.erp100.vn.");
  }

  try {
    const res = await chrome.tabs.sendMessage(tab.id, { action, payload });
    if (!res?.ok) throw new Error(res?.error || "Không nhận được phản hồi từ trang ERP.");
    if (res.data?.error) throw new Error(res.data.error);
    return res.data;
  } catch (err) {
    if (String(err.message || "").includes("Receiving end does not exist")) {
      throw new Error("Hãy tải lại trang ERP (F5) một lần sau khi cập nhật Extension.");
    }
    throw err;
  }
}

async function refreshStatus() {
  try {
    const data = await sendToActiveErpTab("PING_STATUS");
    statusDot.className = "brand-dot online";
    const extra = data.currentPromNumber ? ` • ${data.currentPromNumber}` : "";
    const modalText = data.openModalsCount > 0 ? ` • Modal P${data.activeModalPageId || "?"}` : "";
    pageStatus.textContent = `Đã kết nối • Page ${data.pageId || "?"}${extra}${modalText}`;
  } catch (err) {
    statusDot.className = "brand-dot offline";
    pageStatus.textContent = err.message;
  }
}

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function showAiMessage(text, type = "") {
  aiMessage.className = `hint ${type}`.trim();
  aiMessage.textContent = text;
}

function showKmMessage(text, type = "") {
  kmMessage.className = `hint ${type}`.trim();
  kmMessage.textContent = text;
}

// ===================== AI JSON PARSER & FILL =====================

function extractJsonFromText(raw) {
  const trimmed = (raw || "").trim();
  if (!trimmed) throw new Error("Hãy dán JSON từ Claude / Gemini Pro trước.");

  // Bóc code block ```json ... ``` nếu người dùng copy cả markdown
  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenceMatch ? fenceMatch[1].trim() : trimmed;

  try {
    return JSON.parse(candidate);
  } catch (_) {
    // Thử cắt từ dấu { đầu đến } cuối
    const start = candidate.indexOf("{");
    const end = candidate.lastIndexOf("}");
    if (start !== -1 && end > start) {
      return JSON.parse(candidate.slice(start, end + 1));
    }
    throw new Error("JSON không hợp lệ. Hãy kiểm tra lại đoạn copy từ Claude / Gemini Pro.");
  }
}

function renderManualLovList(list) {
  if (!Array.isArray(list) || list.length === 0) {
    manualLovBox.classList.add("hidden");
    manualLovBox.innerHTML = "";
    return;
  }

  manualLovBox.classList.remove("hidden");
  manualLovBox.innerHTML = `
    <div><strong>⚠️ Cần chọn tay trên Popup LOV (${list.length} ô):</strong></div>
    ${list
      .map(
        (m, idx) => `
      <div class="manual-lov-row">
        <div>
          <div><strong>${escapeHtml(m.grid)}</strong></div>
          <div class="item-meta">${escapeHtml(m.code || "")} ${m.name ? "— " + escapeHtml(m.name) : ""}</div>
          ${m.reason ? `<div class="item-meta" style="color:#b45309;">Lý do: ${escapeHtml(m.reason)}</div>` : ""}
        </div>
        ${
          m.code
            ? `<button class="btn btn-outline btn-xs" data-copy-code="${escapeHtml(m.code)}" id="copyLov_${idx}">Copy mã</button>`
            : ""
        }
      </div>
    `
      )
      .join("")}
  `;

  manualLovBox.querySelectorAll("[data-copy-code]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      await navigator.clipboard.writeText(btn.dataset.copyCode);
      btn.textContent = "Đã copy!";
      setTimeout(() => (btn.textContent = "Copy mã"), 1200);
    });
  });
}

function randomCtkmCode() {
  return `CTKM${Math.floor(1000 + Math.random() * 9000)}`;
}

function renderAiPreview(data) {
  parsedAiData = data;
  aiPreviewBox.classList.remove("hidden");
  renderManualLovList([]);

  const h = data.header || {};
  const tiers = Array.isArray(data.tiers) ? data.tiers : [];
  const items = Array.isArray(data.items) ? data.items : [];
  const objects = Array.isArray(data.objects) ? data.objects : [];

  aiPromNumberInput.value = (h.promNumber || "").trim() || randomCtkmCode();
  aiPreviewTitle.textContent = h.promName || "(Chưa có tên CTKM)";
  aiPreviewBadges.innerHTML = `
    <span class="mini-badge">${escapeHtml(h.dateFrom || "?")} → ${escapeHtml(h.dateTo || "?")}</span>
    <span class="mini-badge">Bậc: ${tiers.length}</span>
    <span class="mini-badge">SKU: ${items.length}</span>
    <span class="mini-badge">Đối tượng: ${objects.length}</span>
  `;

  const rowsHtml = [];

  tiers.forEach((t, i) => {
    rowsHtml.push(`
      <div class="preview-row">
        <strong>Bậc ${escapeHtml(t.line ?? i + 1)}:</strong>
        ${escapeHtml(t.condBasis || "")} • Ngưỡng ${escapeHtml(t.minQty ?? t.minAmount ?? "")} ${escapeHtml(t.minUom || "")}
        → ${escapeHtml(t.resultType || "")} ${escapeHtml(t.giftQty ?? t.rate ?? t.discountAmount ?? "")} ${escapeHtml(t.giftUom || "")}
        ${t.giftItemCode ? `<div class="item-meta">Quà: <code>${escapeHtml(t.giftItemCode)}</code> ${escapeHtml(t.giftItemName || "")}</div>` : ""}
      </div>
    `);
  });

  items.forEach((it) => {
    rowsHtml.push(`
      <div class="preview-row">
        <div class="preview-row-top">
          <strong>SKU (${escapeHtml(it.role || "C")}): ${escapeHtml(it.uom || "")}</strong>
          ${it.skuCode ? `<code>${escapeHtml(it.skuCode)}</code>` : `<span style="color:#dc2626">Thiếu mã</span>`}
        </div>
        <div class="item-meta">${escapeHtml(it.skuName || "")}</div>
      </div>
    `);
  });

  objects.forEach((o) => {
    rowsHtml.push(`
      <div class="preview-row">
        <div class="preview-row-top">
          <strong>${escapeHtml(o.objectType || "CUSTOMER")} (${o.includeFlag === "N" ? "Loại trừ" : "Áp"})</strong>
          ${o.objectCode ? `<code>${escapeHtml(o.objectCode)}</code>` : `<span style="color:#dc2626">Thiếu mã</span>`}
        </div>
        <div class="item-meta">${escapeHtml(o.objectName || "")}</div>
      </div>
    `);
  });

  if (Array.isArray(data.warnings) && data.warnings.length > 0) {
    rowsHtml.push(`
      <div class="preview-row" style="border-color:#fde68a;background:#fffbeb;">
        <strong>⚠️ AI cảnh báo:</strong> ${escapeHtml(data.warnings.join(" | "))}
      </div>
    `);
  }

  aiPreviewDetails.innerHTML = rowsHtml.join("");

  btnAiFillPit.disabled = items.length === 0;
  btnAiFillPit.textContent =
    items.length > 0
      ? `3️⃣ Bước 3: Điền ${items.length} SKU vào bảng Ig_Pit`
      : "3️⃣ Bước 3: Không có dòng SKU (Ig_Pit)";
}

btnRollAiCode.addEventListener("click", () => {
  aiPromNumberInput.value = randomCtkmCode();
});

btnParseAiJson.addEventListener("click", () => {
  try {
    const obj = extractJsonFromText(aiJsonInput.value);
    renderAiPreview(obj);
    showAiMessage("Đọc JSON thành công! Bấm Bước 1 để điền Header -> bấm Lưu trên ERP -> rồi bấm Bước 2.", "success");
  } catch (err) {
    aiPreviewBox.classList.add("hidden");
    showAiMessage(err.message, "error");
  }
});

btnClearAi.addEventListener("click", () => {
  aiJsonInput.value = "";
  parsedAiData = null;
  aiPreviewBox.classList.add("hidden");
  renderManualLovList([]);
  showAiMessage("");
});

function waitMs(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function waitForStatusCondition(predicate, timeoutMs = 15000, intervalMs = 600) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const st = await sendToActiveErpTab("PING_STATUS");
      if (predicate(st)) return st;
    } catch (_) {
      // Trang ERP đang reload sau khi bấm Lưu -> tiếp tục chờ
    }
    await waitMs(intervalMs);
  }
  return null;
}

btnAiAutoAll.addEventListener("click", async () => {
  if (!parsedAiData) return;
  btnAiAutoAll.disabled = true;
  renderManualLovList([]);

  try {
    // 1. Điền Header + tự bấm Lưu
    showAiMessage("⏳ [1/3] Đang điền Thông tin chung & bấm Lưu...");
    const headerRes = await sendToActiveErpTab("FILL_CTKM_AI_HEADER", {
      aiData: parsedAiData,
      customPromNumber: aiPromNumberInput.value.trim(),
    });
    aiPromNumberInput.value = headerRes.promNumber;

    await waitMs(250);
    await sendToActiveErpTab("CLICK_SAVE_ALL");

    // Chờ ERP lưu xong và có PROM_ID
    showAiMessage("⏳ [1/3] Đang chờ ERP lưu Header & cấp Mã hệ thống...");
    const stAfterHeader = await waitForStatusCondition(
      (st) => st && st.pageId === "15020310201" && Boolean(st.currentPromId),
      18000,
      700
    );
    if (!stAfterHeader) {
      throw new Error(
        "Hết thời gian chờ ERP lưu Header (kiểm tra xem trên ERP có báo lỗi thiếu trường hoặc trùng Mã CTKM không)."
      );
    }

    // 2. Điền Bậc (Ig_Pde) + Đối tượng (Ig_Pob)
    const hasTiers = Array.isArray(parsedAiData.tiers) && parsedAiData.tiers.length > 0;
    const hasObjects = Array.isArray(parsedAiData.objects) && parsedAiData.objects.length > 0;
    const hasItems = Array.isArray(parsedAiData.items) && parsedAiData.items.length > 0;
    const allManualLov = [];

    if (hasTiers || hasObjects) {
      showAiMessage("⏳ [2/3] Đang điền Bậc điều kiện & Đối tượng áp dụng...");
      const detRes = await sendToActiveErpTab("FILL_CTKM_AI_DETAILS", {
        aiData: parsedAiData,
        autoLookupLov: chkAutoLov.checked,
      });

      if (detRes.manualLovNeeded?.length) {
        allManualLov.push(...detRes.manualLovNeeded);
        renderManualLovList(allManualLov);
        showAiMessage(
          `⚠️ Đã điền Header + Bậc + Đối tượng, nhưng có ${detRes.manualLovNeeded.length} ô Popup LOV chưa tự chọn được. Hãy chọn tay ô đó -> bấm Lưu trên ERP -> rồi bấm Bước 3.`,
          "warning"
        );
        return;
      }

      // Tự bấm Lưu sau Bước 2
      showAiMessage("⏳ [2/3] Đang bấm Lưu Bậc & Đối tượng...");
      await waitMs(300);
      await sendToActiveErpTab("CLICK_SAVE_ALL");
      await waitMs(1500);
    }

    // 3. Điền Sản phẩm của bậc (Ig_Pit)
    if (hasItems) {
      showAiMessage("⏳ [3/3] Đang chọn bậc vừa lưu & điền danh sách SKU (Ig_Pit)...");
      let pdeId = null;
      const startPde = Date.now();
      while (Date.now() - startPde < 12000 && !pdeId) {
        try {
          const selRes = await sendToActiveErpTab("SELECT_FIRST_PDE");
          if (selRes?.pdeId) pdeId = selRes.pdeId;
        } catch (_) {}
        if (!pdeId) await waitMs(700);
      }

      if (!pdeId) {
        throw new Error(
          "Chưa lấy được bậc vừa lưu (PDE_ID). Hãy click vào dòng bậc ở bảng trên rồi bấm 'Bước 3' bên dưới."
        );
      }

      const pitRes = await sendToActiveErpTab("FILL_CTKM_AI_PIT", {
        items: parsedAiData.items,
        autoLookupLov: chkAutoLov.checked,
      });

      if (pitRes.manualLovNeeded?.length) {
        allManualLov.push(...pitRes.manualLovNeeded);
        renderManualLovList(allManualLov);
        showAiMessage(
          `⚠️ Đã thêm ${pitRes.pitInserted} dòng SKU nhưng còn ${pitRes.manualLovNeeded.length} ô SKU cần chọn tay trên Popup LOV, xong bấm Lưu trên ERP.`,
          "warning"
        );
        return;
      }

      showAiMessage("⏳ [3/3] Đang bấm Lưu hoàn tất CTKM...");
      await waitMs(300);
      await sendToActiveErpTab("CLICK_SAVE_ALL");
    }

    showAiMessage(
      `✅ Hoàn tất tự động tạo CTKM (${headerRes.promNumber})! Hãy kiểm tra lại 1 lượt trên màn hình ERP.`,
      "success"
    );
    refreshStatus();
  } catch (err) {
    showAiMessage(err.message, "error");
  } finally {
    btnAiAutoAll.disabled = false;
  }
});

btnAiFillHeader.addEventListener("click", async () => {
  if (!parsedAiData) return;
  btnAiFillHeader.disabled = true;
  showAiMessage("Đang điền Thông tin chung (Header)...");

  try {
    const res = await sendToActiveErpTab("FILL_CTKM_AI_HEADER", {
      aiData: parsedAiData,
      customPromNumber: aiPromNumberInput.value.trim(),
    });
    aiPromNumberInput.value = res.promNumber;
    showAiMessage(
      `Xong Bước 1: đã điền ${res.headerFilled} ô Header (Mã: ${res.promNumber}). Giờ hãy bấm nút 'Lưu' trên ERP, sau đó bấm Bước 2!`,
      "success"
    );
  } catch (err) {
    showAiMessage(err.message, "error");
  } finally {
    btnAiFillHeader.disabled = false;
  }
});

btnAiFillDetails.addEventListener("click", async () => {
  if (!parsedAiData) return;
  btnAiFillDetails.disabled = true;
  showAiMessage("Đang điền Bậc điều kiện (Ig_Pde) & Đối tượng (Ig_Pob)...");

  try {
    const res = await sendToActiveErpTab("FILL_CTKM_AI_DETAILS", {
      aiData: parsedAiData,
      autoLookupLov: chkAutoLov.checked,
    });

    renderManualLovList(res.manualLovNeeded);
    const msg = `Xong Bước 2: đã thêm ${res.pdeInserted} bậc, ${res.pobInserted} đối tượng (tự chọn ${res.lovPicked} LOV).`;
    showAiMessage(
      msg + (parsedAiData.items?.length ? " Hãy bấm 'Lưu' trên ERP, click chọn bậc vừa lưu rồi bấm Bước 3." : " Hãy kiểm tra rồi bấm 'Lưu' trên ERP."),
      res.manualLovNeeded?.length ? "warning" : "success"
    );
  } catch (err) {
    showAiMessage(err.message, "error");
  } finally {
    btnAiFillDetails.disabled = false;
  }
});

btnAiFillPit.addEventListener("click", async () => {
  if (!parsedAiData?.items?.length) return;
  btnAiFillPit.disabled = true;
  showAiMessage("Đang điền danh sách SKU vào bảng Ig_Pit...");

  try {
    const res = await sendToActiveErpTab("FILL_CTKM_AI_PIT", {
      items: parsedAiData.items,
      autoLookupLov: chkAutoLov.checked,
    });

    renderManualLovList(res.manualLovNeeded);
    showAiMessage(
      `Xong Bước 3: đã thêm ${res.pitInserted} dòng SKU vào bậc (PDE_ID=${res.pdeId}), tự chọn ${res.lovPicked} LOV. Hãy kiểm tra rồi bấm 'Lưu' trên ERP.`,
      res.manualLovNeeded?.length ? "warning" : "success"
    );
  } catch (err) {
    showAiMessage(err.message, "error");
  } finally {
    btnAiFillPit.disabled = false;
  }
});

// ===================== CTKM CLONE & FILL =====================

function getVal(item) {
  if (!item) return "";
  return typeof item === "object" && "value" in item ? String(item.value ?? "") : String(item);
}

function renderActiveCtkm(data, labelOverride = "") {
  activeCtkmData = data;
  if (!data) {
    capturedBox.classList.add("hidden");
    return;
  }

  capturedBox.classList.remove("hidden");
  const promNo = getVal(data.header?.P15020310201_PROM_NUMBER);
  const promName = getVal(data.header?.P15020310201_PROM_NAME);
  const dateFrom = getVal(data.header?.P15020310201_PRO_DATE_FROM);
  const dateTo = getVal(data.header?.P15020310201_PRO_DATE_TO);

  capturedSummaryTitle.textContent =
    labelOverride || (promNo ? `Đang giữ mẫu từ: ${promNo}` : "Dữ liệu CTKM đã nạp");

  const pdeCount = data.pdeRows?.length || 0;
  const pitCount = data.pitRows?.length || 0;
  const pobCount = data.pobRows?.length || 0;

  capturedBadges.innerHTML = `
    <span class="mini-badge">Bậc: ${pdeCount}</span>
    <span class="mini-badge">SKU (Ig_Pit): ${pitCount}</span>
    <span class="mini-badge">Đối tượng: ${pobCount}</span>
  `;

  inputPromNumber.value = promNo ? `${promNo}-COPY` : "";
  inputPromName.value = promName;
  inputDateFrom.value = dateFrom;
  inputDateTo.value = dateTo;

  chkFillPde.checked = pdeCount > 0;
  chkFillPob.checked = pobCount > 0;
  btnFillPit.disabled = pitCount === 0;
  btnFillPit.textContent =
    pitCount > 0
      ? `📦 Bước 2: Điền ${pitCount} dòng Sản phẩm (Ig_Pit)`
      : "📦 Bước 2: Không có dòng Sản phẩm (Ig_Pit)";
}

btnCaptureCtkm.addEventListener("click", async () => {
  btnCaptureCtkm.disabled = true;
  showKmMessage("Đang đọc dữ liệu CTKM trên trang...");
  try {
    const data = await sendToActiveErpTab("CAPTURE_CTKM");
    renderActiveCtkm(data);
    await chrome.storage.local.set({ [STORAGE_KEY_LAST_CLONE]: data });
    showKmMessage(
      `Đã chép xong! (${data.pdeRows.length} bậc, ${data.pitRows.length} SKU, ${data.pobRows.length} đối tượng).`,
      "success"
    );
  } catch (err) {
    showKmMessage(err.message, "error");
  } finally {
    btnCaptureCtkm.disabled = false;
  }
});

btnFillStep1.addEventListener("click", async () => {
  if (!activeCtkmData) return;
  btnFillStep1.disabled = true;
  showKmMessage("Đang điền Thông tin chung, Bậc & Đối tượng...");

  try {
    const res = await sendToActiveErpTab("FILL_CTKM_STEP1", {
      data: activeCtkmData,
      overrides: {
        promNumber: inputPromNumber.value.trim(),
        promName: inputPromName.value.trim(),
        dateFrom: inputDateFrom.value.trim(),
        dateTo: inputDateTo.value.trim(),
      },
      options: {
        fillHeader: chkFillHeader.checked,
        fillPde: chkFillPde.checked,
        fillPob: chkFillPob.checked,
      },
    });

    const summary = `Đã điền ${res.headerFilled} ô Header, ${res.pdeInserted} dòng Bậc, ${res.pobInserted} dòng Đối tượng.`;
    showKmMessage(summary, res.warnings?.length ? "warning" : "success");
  } catch (err) {
    showKmMessage(err.message, "error");
  } finally {
    btnFillStep1.disabled = false;
  }
});

btnFillPit.addEventListener("click", async () => {
  if (!activeCtkmData?.pitRows?.length) return;
  btnFillPit.disabled = true;
  showKmMessage("Đang điền Sản phẩm của bậc (Ig_Pit)...");
  try {
    const res = await sendToActiveErpTab("FILL_CTKM_PIT", {
      pitRows: activeCtkmData.pitRows,
    });
    showKmMessage(
      `Đã thêm ${res.pitInserted} dòng sản phẩm vào bậc (PDE_ID=${res.pdeId}). Hãy kiểm tra rồi bấm 'Lưu' trên ERP.`,
      res.warning ? "warning" : "success"
    );
  } catch (err) {
    showKmMessage(err.message, "error");
  } finally {
    btnFillPit.disabled = false;
  }
});

// ===================== PRESETS =====================

async function loadStorage() {
  const stored = await chrome.storage.local.get([STORAGE_KEY_PRESETS, STORAGE_KEY_LAST_CLONE]);
  userPresets = Array.isArray(stored[STORAGE_KEY_PRESETS]) ? stored[STORAGE_KEY_PRESETS] : [];
  if (stored[STORAGE_KEY_LAST_CLONE]) {
    renderActiveCtkm(stored[STORAGE_KEY_LAST_CLONE]);
  }
  renderPresets();
}

async function saveUserPresets() {
  await chrome.storage.local.set({ [STORAGE_KEY_PRESETS]: userPresets });
  renderPresets();
}

function renderPresets() {
  const allPresets = [...userPresets, ...DEFAULT_PRESETS];
  presetList.innerHTML = allPresets
    .map((p) => {
      const pde = p.data?.pdeRows?.length || 0;
      const pit = p.data?.pitRows?.length || 0;
      const pob = p.data?.pobRows?.length || 0;
      const meta = p.builtin
        ? "Mẫu mặc định (Header chuẩn)"
        : `Mẫu cá nhân • ${pde} bậc • ${pit} SKU • ${pob} đối tượng`;

      return `
        <div class="preset-item">
          <div class="preset-top">
            <div>
              <div class="preset-name">${escapeHtml(p.name)}</div>
              <div class="preset-meta">${escapeHtml(meta)}</div>
            </div>
          </div>
          <div class="preset-btns">
            <button class="btn btn-secondary btn-xs" data-preset-load="${escapeHtml(p.id)}">Nạp vào form</button>
            <button class="btn btn-primary btn-xs" data-preset-apply="${escapeHtml(p.id)}">Điền ngay</button>
            ${
              p.builtin
                ? ""
                : `<button class="btn btn-danger-ghost btn-xs" data-preset-del="${escapeHtml(p.id)}">Xóa</button>`
            }
          </div>
        </div>
      `;
    })
    .join("");

  presetList.querySelectorAll("[data-preset-load]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const preset = allPresets.find((x) => x.id === btn.dataset.presetLoad);
      if (!preset) return;
      renderActiveCtkm(preset.data, `Mẫu: ${preset.name}`);
      showKmMessage(`Đã nạp mẫu "${preset.name}". Chỉnh Mã/Tên/Ngày rồi bấm Bước 1.`, "success");
    });
  });

  presetList.querySelectorAll("[data-preset-apply]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const preset = allPresets.find((x) => x.id === btn.dataset.presetApply);
      if (!preset) return;
      btn.disabled = true;
      try {
        const res = await sendToActiveErpTab("FILL_CTKM_STEP1", {
          data: preset.data,
          options: {
            fillHeader: true,
            fillPde: (preset.data?.pdeRows?.length || 0) > 0,
            fillPob: (preset.data?.pobRows?.length || 0) > 0,
          },
        });
        showKmMessage(
          `Đã áp dụng mẫu "${preset.name}" (${res.headerFilled} ô Header, ${res.pdeInserted} bậc, ${res.pobInserted} đối tượng).`,
          "success"
        );
      } catch (err) {
        showKmMessage(err.message, "error");
      } finally {
        btn.disabled = false;
      }
    });
  });

  presetList.querySelectorAll("[data-preset-del]").forEach((btn) => {
    btn.addEventListener("click", async () => {
      userPresets = userPresets.filter((x) => x.id !== btn.dataset.presetDel);
      await saveUserPresets();
      showKmMessage("Đã xóa mẫu.", "success");
    });
  });
}

btnSavePreset.addEventListener("click", async () => {
  if (!activeCtkmData) {
    showKmMessage("Chưa có dữ liệu CTKM để lưu thành mẫu.", "error");
    return;
  }
  const name = inputPresetName.value.trim();
  if (!name) {
    showKmMessage("Hãy nhập tên mẫu trước khi lưu.", "error");
    inputPresetName.focus();
    return;
  }
  const cloneData = JSON.parse(JSON.stringify(activeCtkmData));
  if (cloneData.header) delete cloneData.header.P15020310201_PROM_NUMBER;

  userPresets.unshift({
    id: `preset_${Date.now()}`,
    name,
    builtin: false,
    createdAt: new Date().toISOString(),
    data: cloneData,
  });

  inputPresetName.value = "";
  await saveUserPresets();
  showKmMessage(`Đã lưu mẫu "${name}"!`, "success");
});

btnExportPresets.addEventListener("click", () => {
  const blob = new Blob(
    [JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), presets: userPresets }, null, 2)],
    { type: "application/json" }
  );
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `tnc-ctkm-presets-${Date.now()}.json`;
  a.click();
  URL.revokeObjectURL(url);
});

btnImportPresets.addEventListener("click", () => fileImportPresets.click());

fileImportPresets.addEventListener("change", async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  try {
    const parsed = JSON.parse(await file.text());
    const incoming = Array.isArray(parsed.presets) ? parsed.presets : [];
    if (!incoming.length) throw new Error("File không chứa mẫu hợp lệ nào.");
    const existingIds = new Set(userPresets.map((p) => p.id));
    let added = 0;
    incoming.forEach((p) => {
      if (p?.name && p?.data && !existingIds.has(p.id)) {
        userPresets.push({ ...p, builtin: false });
        added++;
      }
    });
    await saveUserPresets();
    showKmMessage(`Đã nhập thêm ${added} mẫu từ file!`, "success");
  } catch (err) {
    showKmMessage(`Lỗi nhập file mẫu: ${err.message}`, "error");
  } finally {
    fileImportPresets.value = "";
  }
});

// ===================== INSPECTOR =====================

function renderInspectResult(data) {
  lastInspectData = data;
  inspectResultCard.classList.remove("hidden");

  const hasModal = data.openModals && data.openModals.length > 0;
  const focusFrame = hasModal ? data.openModals[data.openModals.length - 1] : data.mainPage;

  resultTitle.textContent = hasModal
    ? `Modal: ${focusFrame.modalTitle || focusFrame.title || "Dialog"} (Page ${focusFrame.pageId || "?"})`
    : `${focusFrame.title || "Trang ERP"} (Page ${focusFrame.pageId || "?"})`;

  resultMeta.textContent = `App ${focusFrame.appId || "?"} • APEX ${focusFrame.apexVersion || "?"}${
    hasModal ? ` • Kèm trang chính Page ${data.mainPage.pageId || "?"}` : ""
  }`;

  const s = focusFrame.summary;
  statsGrid.innerHTML = `
    <div class="stat-box"><div class="stat-value">${s.itemsCount}</div><div class="stat-label">Ô nhập liệu</div></div>
    <div class="stat-box"><div class="stat-value">${s.interactiveGridsCount}</div><div class="stat-label">Bảng IG</div></div>
    <div class="stat-box"><div class="stat-value">${s.buttonsCount}</div><div class="stat-label">Nút bấm</div></div>
  `;

  itemsList.innerHTML =
    focusFrame.items.length === 0
      ? `<div class="list-item muted">Không phát hiện ô nhập liệu nào.</div>`
      : focusFrame.items
          .map(
            (it) => `
          <div class="list-item">
            <div>
              <span class="item-id">${escapeHtml(it.id || it.name || "(no-id)")}</span>
              ${it.required ? '<strong style="color:#dc2626"> *</strong>' : ""}
            </div>
            <div class="item-meta">
              ${escapeHtml(it.label || "(Không có nhãn)")} • ${escapeHtml(it.apexItemType || it.inputType || it.tagName)}
              ${it.isPopupLov ? " • Popup LOV" : ""}
            </div>
          </div>`
          )
          .join("");

  const igRegions = focusFrame.regions.filter((r) => r.interactiveGrid);
  if (igRegions.length === 0) {
    gridsBlock.classList.add("hidden");
  } else {
    gridsBlock.classList.remove("hidden");
    gridsList.innerHTML = igRegions
      .map(
        (r) => `
        <div class="list-item">
          <div><span class="item-id">${escapeHtml(r.id)}</span> — ${escapeHtml(r.title || "Interactive Grid")}</div>
          <div class="item-meta">${r.interactiveGrid.editable ? "Cho phép sửa" : "Chỉ đọc"} • ${r.interactiveGrid.columns.length} cột</div>
          <div class="item-meta">${escapeHtml(r.interactiveGrid.columns.map((c) => `${c.name} (${c.heading})`).join(", "))}</div>
        </div>`
      )
      .join("");
  }
}

btnInspect.addEventListener("click", async () => {
  btnInspect.disabled = true;
  inspectMessage.className = "hint";
  inspectMessage.textContent = "Đang quét trang ERP...";
  try {
    const data = await sendToActiveErpTab("INSPECT_PAGE");
    renderInspectResult(data);
    inspectMessage.className = "hint success";
    inspectMessage.textContent = "Quét thành công! Bạn có thể Copy hoặc Tải file JSON bên dưới.";
    refreshStatus();
  } catch (err) {
    inspectMessage.className = "hint error";
    inspectMessage.textContent = err.message;
  } finally {
    btnInspect.disabled = false;
  }
});

btnCopyJson.addEventListener("click", async () => {
  if (!lastInspectData) return;
  await navigator.clipboard.writeText(JSON.stringify(lastInspectData, null, 2));
  btnCopyJson.textContent = "Đã copy!";
  setTimeout(() => (btnCopyJson.textContent = "Copy JSON"), 1500);
});

btnDownloadJson.addEventListener("click", () => {
  if (!lastInspectData) return;
  const hasModal = lastInspectData.openModals?.length > 0;
  const pageId = hasModal
    ? lastInspectData.openModals[lastInspectData.openModals.length - 1].pageId
    : lastInspectData.mainPage?.pageId;
  const blob = new Blob([JSON.stringify(lastInspectData, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `apex-page-${pageId || "unknown"}-${Date.now()}.json`;
  a.click();
  URL.revokeObjectURL(url);
});

btnRefreshStatus.addEventListener("click", refreshStatus);

loadStorage();
refreshStatus();
chrome.tabs.onActivated.addListener(() => refreshStatus());
chrome.tabs.onUpdated.addListener((tabId, changeInfo) => {
  if (changeInfo.status === "complete") refreshStatus();
});
