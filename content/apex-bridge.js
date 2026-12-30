(() => {
  if (window.__TNC_ERP_APEX_BRIDGE_LOADED__) return;
  window.__TNC_ERP_APEX_BRIDGE_LOADED__ = true;

  const CHANNEL = "TNC_ERP_HELPER_BRIDGE";

  const CTKM_HEADER_ITEMS = [
    "P15020310201_JES_ID",
    "P15020310201_PROM_NUMBER",
    "P15020310201_PROM_NAME",
    "P15020310201_PROM_TYPE",
    "P15020310201_PROM_GROUP",
    "P15020310201_PRO_DATE_FROM",
    "P15020310201_PRO_DATE_TO",
    "P15020310201_HOUR_FROM",
    "P15020310201_HOUR_TO",
    "P15020310201_OUN_ID",
    "P15020310201_WEEKDAYS",
    "P15020310201_APPLY_MODE",
    "P15020310201_STACK_MODE",
    "P15020310201_PROM_BASED_TYPE",
    "P15020310201_PRIORITY",
    "P15020310201_BUDGET_AMOUNT",
    "P15020310201_DESCRIPTION",
  ];

  const IG_PDE_COLS = [
    "PDE_LINE",
    "COND_BASIS",
    "COND_MEASURE",
    "MIN_QUANTITY",
    "MIN_VOLUME_UOM",
    "MIN_AMOUNT",
    "MULTIPLE_FLAG",
    "RESULT_TYPE",
    "RATE",
    "DISCOUNT_AMOUNT",
    "MAX_AMOUNT",
    "PROM_VOLUME",
    "PROM_VOLUME_UOM",
    "IIT_ID_PROM_BY",
    "GIFT_MODE",
    "GIFT_VALUE_RULE",
    "GIFT_LIMIT",
    "DESCRIPTION",
  ];

  const IG_PIT_COLS = [
    "TYPE",
    "IIT_ID",
    "ICA_ID",
    "UOM_CODE",
    "APPLY_QUANTITY",
    "MAX_QUANTITY",
    "PRIORITY",
  ];

  const IG_POB_COLS = [
    "OBJECT_TYPE",
    "OBJECT_ID",
    "OBJECT_CODE",
    "INCLUDE_FLAG",
    "QUOTA_QTY",
    "DESCRIPTION",
  ];

  // Static column editor IDs trên Page 15020310201 & Page 12080110203
  const COL_EDITOR_IDS = {
    MIN_VOLUME_UOM: "C6117259700290652776",
    PROM_VOLUME_UOM: "C6117259700290652780",
    IIT_ID_PROM_BY: "C6117259700290652781",
    IIT_ID: "C6117259700290652829",
    UOM_CODE: "C6117259700290652831",
    OBJECT_ID: "C6117259700290652861",
    // Page 12080110203 (Lập phiếu hạch toán - Ig_Jli)
    ACO_ID_CR: "C17184926166124799963",
    ADI_ID_CR: "C17184926317370799964",
    ACO_ID_DR: "C17184926418285799965",
    ADI_ID_DR: "C17184926455424799966",
  };

  function sleep(ms) {
    return new Promise((r) => setTimeout(r, ms));
  }

  function cleanText(text) {
    return (text || "").replace(/\s+/g, " ").trim();
  }

  function normText(text) {
    return cleanText(text)
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/g, "d");
  }

  function isVisible(el) {
    if (!el) return false;
    const style = el.ownerDocument.defaultView.getComputedStyle(el);
    if (style.display === "none" || style.visibility === "hidden" || style.opacity === "0") {
      return false;
    }
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  }

  function findLabel(doc, el) {
    if (!el) return "";
    if (el.id) {
      const direct = doc.querySelector(`label[for="${CSS.escape(el.id)}"]`);
      if (direct) return cleanText(direct.textContent);
    }
    const container = el.closest(".t-Form-fieldContainer, .apex-item-wrapper, .t-Form-inputContainer");
    if (container) {
      const lbl = container.querySelector(".t-Form-label, label");
      if (lbl) return cleanText(lbl.textContent);
    }
    return cleanText(el.getAttribute("aria-label") || el.getAttribute("placeholder") || "");
  }

  // ===================== APEX ITEM HELPERS =====================

  function readApexItem(id) {
    const apex = window.apex;
    if (apex && typeof apex.item === "function") {
      try {
        const it = apex.item(id);
        if (it && it.node) {
          const rawVal = it.getValue();
          let displayValue = "";
          const domEl = document.getElementById(id) || document.getElementById(`${id}_input`);
          if (domEl && typeof domEl.value === "string" && domEl.type !== "hidden") {
            displayValue = domEl.value;
          }
          if (!displayValue && typeof it.displayValueFor === "function" && rawVal) {
            try {
              displayValue = it.displayValueFor(rawVal);
            } catch (_) {}
          }
          const result = { value: rawVal ?? "" };
          if (displayValue && displayValue !== rawVal) {
            result.displayValue = displayValue;
          }
          return result;
        }
      } catch (_) {}
    }

    const el = document.getElementById(id) || document.getElementById(`${id}_input`);
    if (el) {
      return { value: el.value ?? "" };
    }
    return { value: "" };
  }

  function writeApexItem(id, itemData) {
    if (itemData === undefined || itemData === null) return false;
    const val = typeof itemData === "object" && "value" in itemData ? itemData.value : itemData;
    const disp = typeof itemData === "object" && "displayValue" in itemData ? itemData.displayValue : undefined;

    if (val === undefined || val === null) return false;
    const apex = window.apex;

    if (apex && typeof apex.item === "function") {
      try {
        const it = apex.item(id);
        if (it && it.node) {
          if (disp !== undefined && disp !== "" && disp !== val) {
            it.setValue(val, disp, false);
          } else {
            it.setValue(val, undefined, false);
          }

          const hiddenEl = document.getElementById(`${id}_HIDDENVALUE`);
          if (hiddenEl && typeof val === "string") {
            hiddenEl.value = val;
          }
          const dateInput = document.getElementById(`${id}_input`);
          if (dateInput && typeof val === "string" && dateInput.value !== val) {
            dateInput.value = val;
            dateInput.dispatchEvent(new Event("change", { bubbles: true }));
          }
          return true;
        }
      } catch (_) {}
    }

    const el = document.getElementById(id) || document.getElementById(`${id}_input`);
    if (el) {
      el.value = Array.isArray(val) ? val.join(":") : String(val);
      el.dispatchEvent(new Event("input", { bubbles: true }));
      el.dispatchEvent(new Event("change", { bubbles: true }));
      return true;
    }
    return false;
  }

  // Khớp text ĐVT (VD: "Thùng", "Lon", "Chai") với option thật trong select của IG
  function matchSelectOption(editorId, targetText) {
    if (!targetText) return null;
    const sel = document.getElementById(editorId);
    if (!sel || sel.tagName !== "SELECT") return targetText;

    const targetNorm = normText(targetText);
    for (const opt of sel.options) {
      if (!opt.value) continue;
      if (normText(opt.value) === targetNorm || normText(opt.textContent) === targetNorm) {
        return { v: opt.value, d: cleanText(opt.textContent) };
      }
    }
    for (const opt of sel.options) {
      if (!opt.value) continue;
      if (normText(opt.textContent).includes(targetNorm)) {
        return { v: opt.value, d: cleanText(opt.textContent) };
      }
    }
    return targetText;
  }

  // ===================== INTERACTIVE GRID HELPERS =====================

  function getIgContext(regionId) {
    const apex = window.apex;
    const region = apex?.region?.(regionId);
    if (!region || typeof region.widget !== "function") {
      return null;
    }
    const ig = region.widget();
    try {
      const actions = ig.interactiveGrid("getActions");
      if (actions && actions.lookup("edit")) {
        actions.set("edit", true);
      }
    } catch (_) {}
    const gridView = ig.interactiveGrid("getViews", "grid");
    const model = gridView?.model;
    if (!model) return null;
    return { ig, gridView, model };
  }

  function insertIgRecord(ctx) {
    let recId = ctx.model.insertNewRecord();
    let rec = recId ? ctx.model.getRecord(recId) : null;
    if (!rec) {
      const actions = ctx.ig.interactiveGrid("getActions");
      if (actions && actions.lookup("row-add-row")) {
        actions.invoke("row-add-row");
        const selected = ctx.gridView.getSelectedRecords?.();
        if (selected && selected.length > 0) {
          rec = selected[0];
          recId = ctx.model.getRecordId(rec);
        }
      }
    }
    return { recId, rec };
  }

  const COL_HEADINGS = {
    IIT_ID_PROM_BY: "Quà cố định",
    IIT_ID: "SKU",
    OBJECT_ID: "Đối tượng",
    ACO_ID_DR: "TK nợ",
    ADI_ID_DR: "MPT nợ",
    ACO_ID_CR: "TK có",
    ADI_ID_CR: "MPT có",
  };

  function findIgCellTd(regionId, recId, colName) {
    const reg = document.getElementById(regionId);
    if (!reg) return null;

    const heading = COL_HEADINGS[colName];
    if (!heading) return null;
    const hNorm = normText(heading);

    const headers = Array.from(reg.querySelectorAll("th.a-GV-header"));
    const targetTh = headers.find((th) => normText(th.textContent) === hNorm);
    if (!targetTh) return null;

    const inFrozen = Boolean(targetTh.closest(".a-GV-w-frozen"));
    const bodyRoot = inFrozen
      ? reg.querySelector(".a-GV-w-frozen .a-GV-bdy")
      : reg.querySelector(".a-GV-w-scroll .a-GV-bdy") || reg.querySelector(".a-GV-bdy");

    if (!inFrozen) {
      const scrollWrap = reg.querySelector(".a-GV-w-scroll");
      if (scrollWrap) {
        scrollWrap.scrollLeft = Math.max(0, targetTh.offsetLeft - 80);
      }
    }

    const rowEl =
      bodyRoot?.querySelector(`tr.a-GV-row[data-id="${CSS.escape(String(recId))}"]`) ||
      bodyRoot?.querySelector("tr.a-GV-row.is-selected") ||
      bodyRoot?.querySelector("tr.a-GV-row:last-child");

    if (!rowEl) return null;

    // Khớp chính xác <td> thẳng hàng theo offsetLeft (tọa độ trong bảng, KHÔNG bị lệch khi header & body chưa kịp sync scrollLeft)
    const thOffsetLeft = targetTh.offsetLeft;
    const tds = Array.from(rowEl.querySelectorAll("td.a-GV-cell"));
    let bestTd = null;
    let bestDiff = Infinity;
    tds.forEach((td) => {
      const diff = Math.abs(td.offsetLeft - thOffsetLeft);
      if (diff < bestDiff) {
        bestDiff = diff;
        bestTd = td;
      }
    });
    return bestDiff < 15 ? bestTd : null;
  }

  // Dùng chính cơ chế RESOLVE_MANY tích hợp sẵn trong window.gsPopupLov (không cần mở popup!)
  async function resolveGsPopupLovCell(ctx, recId, rec, colName, searchCode, fallbackName = "") {
    const candidates = [];
    if (searchCode) candidates.push(String(searchCode).trim());
    if (fallbackName && String(fallbackName).trim() !== String(searchCode || "").trim()) {
      candidates.push(String(fallbackName).trim());
    }
    if (candidates.length === 0) {
      return { picked: false, reason: "Không có mã/tên để tra" };
    }

    const waitGsIdle = async () => {
      await sleep(120); // chờ debounce 30ms của gsPopupLov.ue() đẩy vào queue
      if (window.gsPopupLov && typeof window.gsPopupLov.whenIdle === "function") {
        try {
          await Promise.race([Promise.resolve(window.gsPopupLov.whenIdle()), sleep(5000)]);
        } catch (_) {}
      } else {
        await sleep(1200);
      }
      await sleep(120);
    };

    let lastErr = "";
    for (const q of candidates) {
      try {
        ctx.model.setValue(rec, colName, q);
        await waitGsIdle();

        const cur = ctx.model.getValue(rec, colName);
        const meta = ctx.model.getRecordMetadata(recId);
        const fieldMeta = meta?.fields?.[colName];

        // Khi RESOLVE_MANY thành công, gsPopupLov ghi { v: idNộiBộ, d: tênHiểnThị } và xóa lỗi validity
        if (cur && typeof cur === "object" && cur.v && !fieldMeta?.error) {
          if (String(cur.v) !== q || (cur.d && String(cur.d) !== q)) {
            return { picked: true, resolved: cur };
          }
        }
        lastErr = fieldMeta?.message || `Không khớp duy nhất với "${q}"`;
      } catch (err) {
        lastErr = err.message || String(err);
      }
    }

    // Xóa giá trị chuỗi thô lỗi để người dùng dễ chọn tay nếu không khớp duy nhất
    try {
      ctx.model.setValue(rec, colName, "");
      ctx.model.setValidity("valid", recId, colName);
    } catch (_) {}

    return { picked: false, reason: lastErr || "Không tự nhận diện được mã SKU" };
  }

  // Thử tự động mở Popup LOV của cell IG (dùng cho POPUP_KEY_LOV như OBJECT_ID)
  async function tryAutoPickLovCell(ctx, regionId, recId, colName, editorId, searchCode, fallbackName = "") {
    if (!searchCode && !fallbackName) return { picked: false, reason: "Không có mã/tên để tra" };

    const isOnScreen = (el) => {
      if (!el || !isVisible(el)) return false;
      const r = el.getBoundingClientRect();
      return r.width > 10 && r.height > 10 && r.left > -500 && r.top > -500;
    };

    const tryQuery = async (popup, searchBox, isGsPlov, queryText) => {
      searchBox.focus();
      searchBox.value = queryText;
      searchBox.dispatchEvent(new Event("input", { bubbles: true }));
      if (isGsPlov) {
        searchBox.dispatchEvent(new KeyboardEvent("keyup", { key: "a", bubbles: true }));
      } else {
        // APEX Popup LOV: chỉ bấm nút kính lúp tìm kiếm, KHÔNG gửi Enter (Enter có thể đóng popup)
        searchBox.dispatchEvent(new Event("change", { bubbles: true }));
        const searchBtn = popup.querySelector(
          ".a-PopupLOV-searchBar button, button.a-Button--popupLOV-search, button[type='submit']"
        );
        if (searchBtn) {
          searchBtn.click();
        } else {
          searchBox.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", keyCode: 13, bubbles: true }));
        }
      }

      const qNorm = normText(queryText);
      const rowSel = isGsPlov
        ? ".gs-plov-tbl tbody tr"
        : ".a-PopupLOV-results .a-IconList-item, .a-PopupLOV-results tbody tr, tbody tr, [role='option']";

      const deadline = Date.now() + 3500;
      await sleep(500);
      let lastRowsCount = 0;
      let lastSample = "";
      while (Date.now() < deadline) {
        if (!isVisible(popup)) return { ok: false, rowsCount: lastRowsCount, sample: "popup-closed" };
        const rows = Array.from(popup.querySelectorAll(rowSel)).filter(isVisible);
        lastRowsCount = rows.length;
        if (rows.length > 0) lastSample = cleanText(rows[0].textContent).slice(0, 40);

        const exactHit = rows.find((r) => normText(r.textContent).includes(qNorm));
        if (exactHit) {
          exactHit.click();
          await sleep(250);
          if (isVisible(popup)) {
            exactHit.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
            await sleep(250);
          }
          return { ok: true };
        }
        if (rows.length === 1 && !normText(rows[0].textContent).includes("khong co") && !normText(rows[0].textContent).includes("no data")) {
          rows[0].click();
          await sleep(250);
          if (isVisible(popup)) {
            rows[0].dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
            await sleep(250);
          }
          return { ok: true };
        }
        await sleep(200);
      }
      return { ok: false, rowsCount: lastRowsCount, sample: lastSample };
    };

    try {
      // 0. Cuộn tới đúng bảng IG trước
      document.getElementById(regionId)?.scrollIntoView({ block: "center" });
      await sleep(150);

      // 1. Bật đúng nút "Sửa" (a-Toolbar-toggleButton) trên toolbar của IG nếu chưa is-active
      const editBtn = Array.from(
        document.querySelectorAll(`#${CSS.escape(regionId)} button.a-Toolbar-toggleButton`)
      ).find((b) => cleanText(b.textContent) === "Sửa");
      if (editBtn && !editBtn.classList.contains("is-active")) {
        editBtn.click();
        await sleep(300);
      }
      try {
        ctx.ig.interactiveGrid("getActions").set("edit", true);
      } catch (_) {}

      // 2. Cuộn ngang tới đúng ô <td> theo tiêu đề cột và nhấp đúp đủ chuỗi chuột (mousedown->mouseup->click->dblclick)
      const targetTd = findIgCellTd(regionId, recId, colName);
      if (targetTd) {
        targetTd.scrollIntoView({ block: "nearest", inline: "center" });
        await sleep(150);
        const r = targetTd.getBoundingClientRect();
        const opts = { bubbles: true, cancelable: true, clientX: r.left + 10, clientY: r.top + 10 };
        targetTd.dispatchEvent(new MouseEvent("mousedown", opts));
        targetTd.dispatchEvent(new MouseEvent("mouseup", opts));
        targetTd.dispatchEvent(new MouseEvent("click", opts));
        await sleep(120);
        targetTd.dispatchEvent(new MouseEvent("mousedown", opts));
        targetTd.dispatchEvent(new MouseEvent("mouseup", opts));
        targetTd.dispatchEvent(new MouseEvent("click", opts));
        targetTd.dispatchEvent(new MouseEvent("dblclick", opts));
        await sleep(300);
      } else {
        ctx.gridView.view$?.grid?.("focus");
        ctx.gridView.view$?.grid?.("gotoCell", recId, colName);
        await sleep(300);
      }

      let inputEl = document.getElementById(editorId);
      const isEditorMountedInGrid = (el) => Boolean(el && el.closest(".a-GV-bdy, .a-GV-w-scroll"));

      if (!inputEl || !isOnScreen(inputEl)) {
        return {
          picked: false,
          reason: `Ô ${colName} chưa mở sửa (tdFound=${Boolean(targetTd)}, editActive=${Boolean(editBtn?.classList.contains("is-active"))})`,
        };
      }

      inputEl.scrollIntoView({ block: "nearest", inline: "center" });
      inputEl.focus();
      await sleep(150);

      // 3. Tìm nút mở LOV nằm cạnh inputEl (trong .a-GV-columnItem hoặc parent)
      const container =
        inputEl.closest(".a-GV-columnItem, .apex-item-group, .gs-plov-wrap, td") || inputEl.parentElement;
      const lovBtn =
        document.getElementById(`${editorId}_lov_btn`) ||
        container?.querySelector(".gs-plov-btn") ||
        container?.querySelector(".a-Button--popupLOV, button");

      const findOpenPopup = () => {
        const gsPop =
          document.getElementById(`${editorId}_gsplov`) ||
          Array.from(document.querySelectorAll(".gs-plov-pop.is-open, .gs-plov-pop")).find(isVisible);
        if (gsPop && isVisible(gsPop)) return { popup: gsPop, isGsPlov: true };

        const apexPop = Array.from(
          document.querySelectorAll(".a-PopupLOV-dialog, .ui-dialog, div[role='dialog']")
        ).find(isVisible);
        if (apexPop) return { popup: apexPop, isGsPlov: false };
        return null;
      };

      const $ = window.apex?.jQuery || window.jQuery;

      // Mở LOV bằng click chuẩn (kèm fallback jQuery trigger / Alt+↓ / ↓)
      if (lovBtn) {
        lovBtn.click();
      } else {
        inputEl.focus();
        inputEl.dispatchEvent(
          new KeyboardEvent("keydown", { key: "ArrowDown", keyCode: 40, altKey: true, bubbles: true })
        );
      }

      let found = null;
      let stepTried = 0;
      const openStart = Date.now();
      const openDeadline = openStart + 2600;
      while (Date.now() < openDeadline) {
        found = findOpenPopup();
        if (found) break;

        const elapsed = Date.now() - openStart;
        if (stepTried === 0 && elapsed > 450) {
          stepTried = 1;
          if (lovBtn && $) {
            $(lovBtn).trigger("click");
          } else if (lovBtn) {
            lovBtn.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
          }
        } else if (stepTried === 1 && elapsed > 1000) {
          stepTried = 2;
          inputEl.focus();
          if ($) {
            $(inputEl).trigger($.Event("keydown", { which: 40, keyCode: 40, altKey: true }));
          } else {
            inputEl.dispatchEvent(
              new KeyboardEvent("keydown", { key: "ArrowDown", keyCode: 40, altKey: true, bubbles: true })
            );
          }
        } else if (stepTried === 2 && elapsed > 1600) {
          stepTried = 3;
          inputEl.focus();
          if ($) {
            $(inputEl).trigger($.Event("keydown", { which: 40, keyCode: 40 }));
          } else {
            inputEl.dispatchEvent(
              new KeyboardEvent("keydown", { key: "ArrowDown", keyCode: 40, bubbles: true })
            );
          }
        }
        await sleep(150);
      }

      if (!found) {
        return {
          picked: false,
          reason: `Không mở được popup ${colName} (mounted=${isEditorMountedInGrid(inputEl)}, btnDis=${Boolean(lovBtn?.disabled)}, editActive=${Boolean(editBtn?.classList.contains("is-active"))})`,
        };
      }

      const { popup, isGsPlov } = found;
      const searchBox = isGsPlov
        ? popup.querySelector("input.gs-plov-q, input[type='text']")
        : popup.querySelector(".a-PopupLOV-search, input[type='text'], input[type='search']");

      if (!searchBox) {
        return { picked: false, reason: `Không tìm thấy ô tìm kiếm trong popup ${colName}` };
      }

      // Thử từ khóa chính trước, nếu không thấy thì thử từ khóa dự phòng
      let lastRes = { ok: false, rowsCount: 0, sample: "" };
      if (searchCode) {
        lastRes = await tryQuery(popup, searchBox, isGsPlov, searchCode);
      }
      if (!lastRes.ok && fallbackName) {
        const shortName = fallbackName.slice(0, 30).trim();
        if (shortName && shortName !== searchCode) {
          lastRes = await tryQuery(popup, searchBox, isGsPlov, shortName);
        }
      }

      if (lastRes.ok) {
        inputEl.dispatchEvent(new Event("change", { bubbles: true }));
        await sleep(150);
        return { picked: true };
      }

      document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", keyCode: 27, bubbles: true }));
      return {
        picked: false,
        reason: `Không khớp "${searchCode || fallbackName}" (rows=${lastRes.rowsCount}, first="${lastRes.sample}")`,
      };
    } catch (err) {
      return { picked: false, reason: err.message || String(err) };
    }
  }

  function readIgRows(regionId, allowedCols) {
    const apex = window.apex;
    if (!apex || typeof apex.region !== "function") return [];
    const region = apex.region(regionId);
    if (!region || typeof region.widget !== "function") return [];

    const ig = region.widget();
    const gridView = ig?.interactiveGrid?.("getViews", "grid");
    const model = gridView?.model;
    if (!model) return [];

    const rows = [];
    model.forEach((record) => {
      const recId = model.getRecordId(record);
      const meta = model.getRecordMetadata(recId);
      if (meta?.deleted) return;

      const rowObj = {};
      allowedCols.forEach((col) => {
        try {
          const val = model.getValue(record, col);
          if (val === undefined || val === null || val === "") return;
          if (typeof val === "object" && "v" in val) {
            if (val.v !== "" && val.v !== null && val.v !== undefined) {
              rowObj[col] = { v: val.v, d: val.d ?? String(val.v) };
            }
          } else {
            rowObj[col] = val;
          }
        } catch (_) {}
      });

      if (Object.keys(rowObj).length > 0) {
        rows.push(rowObj);
      }
    });

    return rows;
  }

  function writeIgRows(regionId, rows, colOrder) {
    if (!Array.isArray(rows) || rows.length === 0) {
      return { inserted: 0 };
    }
    const ctx = getIgContext(regionId);
    if (!ctx) {
      return { inserted: 0, error: `Không tìm thấy bảng ${regionId} trên trang.` };
    }

    let inserted = 0;
    const errors = [];

    rows.forEach((rowObj, idx) => {
      try {
        const { rec } = insertIgRecord(ctx);
        if (!rec) {
          errors.push(`Dòng ${idx + 1}: không thể thêm dòng mới vào ${regionId}.`);
          return;
        }
        colOrder.forEach((col) => {
          if (!(col in rowObj)) return;
          const raw = rowObj[col];
          if (raw === undefined || raw === null || raw === "") return;
          try {
            ctx.model.setValue(rec, col, raw);
          } catch (_) {}
        });
        inserted++;
      } catch (err) {
        errors.push(`Dòng ${idx + 1}: ${err.message || String(err)}`);
      }
    });

    return {
      inserted,
      error: errors.length > 0 ? errors.join(" | ") : undefined,
    };
  }

  // ===================== CTKM ACTIONS (CLONE + AI) =====================

  function assertCtkmPage() {
    const pageId = document.getElementById("pFlowStepId")?.value;
    if (pageId !== "15020310201") {
      throw new Error(
        `Trang hiện tại là Page ${pageId || "?"}. Hãy mở trang "Nhập chương trình khuyến mãi" (Page 15020310201).`
      );
    }
  }

  function captureCtkm() {
    assertCtkmPage();
    const header = {};
    CTKM_HEADER_ITEMS.forEach((id) => {
      header[id] = readApexItem(id);
    });
    return {
      capturedAt: new Date().toISOString(),
      sourcePromId: document.getElementById("P15020310201_PROM_ID")?.value || "",
      header,
      pdeRows: readIgRows("Ig_Pde", IG_PDE_COLS),
      pitRows: readIgRows("Ig_Pit", IG_PIT_COLS),
      pobRows: readIgRows("Ig_Pob", IG_POB_COLS),
    };
  }

  function fillCtkmStep1(payload) {
    assertCtkmPage();
    const { data, overrides = {}, options = {} } = payload || {};
    if (!data) throw new Error("Chưa có dữ liệu CTKM để điền.");

    const report = { headerFilled: 0, pdeInserted: 0, pobInserted: 0, warnings: [] };

    if (options.fillHeader !== false && data.header) {
      const mergedHeader = { ...data.header };
      if (overrides.promNumber) mergedHeader.P15020310201_PROM_NUMBER = { value: overrides.promNumber };
      if (overrides.promName) mergedHeader.P15020310201_PROM_NAME = { value: overrides.promName };
      if (overrides.dateFrom) mergedHeader.P15020310201_PRO_DATE_FROM = { value: overrides.dateFrom };
      if (overrides.dateTo) mergedHeader.P15020310201_PRO_DATE_TO = { value: overrides.dateTo };

      CTKM_HEADER_ITEMS.forEach((id) => {
        const itemVal = mergedHeader[id];
        if (!itemVal) return;
        const val = typeof itemVal === "object" ? itemVal.value : itemVal;
        if ((id === "P15020310201_JES_ID" || id === "P15020310201_OUN_ID") && !val) return;
        if (Array.isArray(val) && val.length === 0) return;
        if (val === "" || val === null || val === undefined) return;
        if (writeApexItem(id, itemVal)) report.headerFilled++;
      });
    }

    if (options.fillPde && Array.isArray(data.pdeRows) && data.pdeRows.length > 0) {
      const res = writeIgRows("Ig_Pde", data.pdeRows, IG_PDE_COLS);
      report.pdeInserted = res.inserted || 0;
      if (res.error) report.warnings.push(`Ig_Pde: ${res.error}`);
    }

    if (options.fillPob && Array.isArray(data.pobRows) && data.pobRows.length > 0) {
      const res = writeIgRows("Ig_Pob", data.pobRows, IG_POB_COLS);
      report.pobInserted = res.inserted || 0;
      if (res.error) report.warnings.push(`Ig_Pob: ${res.error}`);
    }

    return report;
  }

  function fillCtkmPit(payload) {
    assertCtkmPage();
    const rows = payload?.pitRows || [];
    if (!Array.isArray(rows) || rows.length === 0) {
      throw new Error("Bản mẫu hiện tại không có dòng sản phẩm (Ig_Pit) nào.");
    }
    const currentPdeId = document.getElementById("P15020310201_V_PDE_ID")?.value;
    if (!currentPdeId) {
      throw new Error(
        "Chưa chọn bậc đã lưu! Hãy bấm 'Lưu' trên ERP, sau đó click chọn 1 bậc ở bảng 'Bậc điều kiện → kết quả' rồi thử lại."
      );
    }
    const res = writeIgRows("Ig_Pit", rows, IG_PIT_COLS);
    if (res.error && res.inserted === 0) throw new Error(res.error);
    return { pdeId: currentPdeId, pitInserted: res.inserted || 0, warning: res.error };
  }

  function generateCtkmCode() {
    const num = Math.floor(1000 + Math.random() * 9000);
    return `CTKM${num}`;
  }

  // Bước 1 (AI): Chỉ điền Thông tin chung (Header) để người dùng bấm Lưu tạo PROM_ID
  function fillCtkmAiHeader(payload) {
    assertCtkmPage();
    const { aiData, customPromNumber } = payload || {};
    if (!aiData) throw new Error("Thiếu dữ liệu JSON từ AI.");

    const h = aiData.header || {};
    const existingPromNumber = document.getElementById("P15020310201_PROM_NUMBER")?.value?.trim();
    const promNumber =
      (customPromNumber || "").trim() ||
      (h.promNumber || "").trim() ||
      existingPromNumber ||
      generateCtkmCode();

    const headerMap = {
      P15020310201_PROM_NUMBER: promNumber,
      P15020310201_PROM_NAME: h.promName,
      P15020310201_PROM_TYPE: h.promType,
      P15020310201_PROM_GROUP: h.promGroup,
      P15020310201_PRO_DATE_FROM: h.dateFrom,
      P15020310201_PRO_DATE_TO: h.dateTo,
      P15020310201_HOUR_FROM: h.hourFrom,
      P15020310201_HOUR_TO: h.hourTo,
      P15020310201_APPLY_MODE: h.applyMode,
      P15020310201_STACK_MODE: h.stackMode,
      P15020310201_PROM_BASED_TYPE: h.basedType,
      P15020310201_PRIORITY: h.priority !== undefined && h.priority !== null ? String(h.priority) : "",
      P15020310201_BUDGET_AMOUNT: h.budgetAmount,
      P15020310201_DESCRIPTION: h.description,
    };

    let headerFilled = 0;
    Object.entries(headerMap).forEach(([id, val]) => {
      if (val !== undefined && val !== null && val !== "") {
        if (writeApexItem(id, { value: String(val) })) {
          headerFilled++;
        }
      }
    });

    return { headerFilled, promNumber };
  }

  // Bước 2 (AI): Điền Bậc (Ig_Pde) + Đối tượng (Ig_Pob) sau khi đã Lưu Header (có PROM_ID)
  async function fillCtkmAiDetails(payload) {
    assertCtkmPage();
    const { aiData, autoLookupLov = true } = payload || {};
    if (!aiData) throw new Error("Thiếu dữ liệu JSON từ AI.");

    const currentPromId = document.getElementById("P15020310201_PROM_ID")?.value?.trim();
    if (!currentPromId) {
      throw new Error(
        "Phiếu chưa được lưu! Hãy bấm nút 'Lưu' trên ERP sau Bước 1 để hệ thống cấp Mã hệ thống, rồi mới bấm Bước 2."
      );
    }

    const report = {
      promId: currentPromId,
      pdeInserted: 0,
      pobInserted: 0,
      lovPicked: 0,
      manualLovNeeded: [],
    };

    // 1. Tiers -> Ig_Pde
    if (Array.isArray(aiData.tiers) && aiData.tiers.length > 0) {
      const ctx = getIgContext("Ig_Pde");
      if (ctx) {
        for (let i = 0; i < aiData.tiers.length; i++) {
          const t = aiData.tiers[i];
          const { recId, rec } = insertIgRecord(ctx);
          if (!rec) continue;

          const setVal = (col, v) => {
            if (v !== undefined && v !== null && v !== "") {
              try {
                ctx.model.setValue(rec, col, v);
              } catch (_) {}
            }
          };

          setVal("PDE_LINE", String(t.line ?? i + 1));
          setVal("COND_BASIS", t.condBasis);
          setVal("COND_MEASURE", t.condMeasure);
          setVal("MIN_QUANTITY", t.minQty !== null && t.minQty !== undefined ? String(t.minQty) : "");
          if (t.minUom) setVal("MIN_VOLUME_UOM", matchSelectOption(COL_EDITOR_IDS.MIN_VOLUME_UOM, t.minUom));
          setVal("MIN_AMOUNT", t.minAmount !== null && t.minAmount !== undefined ? String(t.minAmount) : "");
          setVal("MULTIPLE_FLAG", t.multipleFlag);
          setVal("RESULT_TYPE", t.resultType);
          setVal("RATE", t.rate !== null && t.rate !== undefined ? String(t.rate) : "");
          setVal("DISCOUNT_AMOUNT", t.discountAmount !== null && t.discountAmount !== undefined ? String(t.discountAmount) : "");
          setVal("MAX_AMOUNT", t.maxAmount !== null && t.maxAmount !== undefined ? String(t.maxAmount) : "");
          setVal("PROM_VOLUME", t.giftQty !== null && t.giftQty !== undefined ? String(t.giftQty) : "");
          if (t.giftUom) setVal("PROM_VOLUME_UOM", matchSelectOption(COL_EDITOR_IDS.PROM_VOLUME_UOM, t.giftUom));
          setVal("GIFT_MODE", t.giftMode);
          setVal("GIFT_VALUE_RULE", t.giftValueRule);
          setVal("GIFT_LIMIT", t.giftLimit !== null && t.giftLimit !== undefined ? String(t.giftLimit) : "");
          setVal("DESCRIPTION", t.description);

          report.pdeInserted++;

          if (t.giftItemCode || t.giftItemName) {
            if (autoLookupLov) {
              const lovRes = await resolveGsPopupLovCell(
                ctx,
                recId,
                rec,
                "IIT_ID_PROM_BY",
                t.giftItemCode || "",
                t.giftItemName || ""
              );
              if (lovRes.picked) {
                report.lovPicked++;
              } else {
                report.manualLovNeeded.push({
                  grid: "Ig_Pde (Quà cố định)",
                  code: t.giftItemCode || "",
                  name: t.giftItemName || "",
                  reason: lovRes.reason || "",
                });
              }
            } else {
              report.manualLovNeeded.push({
                grid: "Ig_Pde (Quà cố định)",
                code: t.giftItemCode || "",
                name: t.giftItemName || "",
              });
            }
          }
        }
      }
    }

    // 2. Objects -> Ig_Pob
    if (Array.isArray(aiData.objects) && aiData.objects.length > 0) {
      const ctx = getIgContext("Ig_Pob");
      if (ctx) {
        for (let i = 0; i < aiData.objects.length; i++) {
          const o = aiData.objects[i];
          const { recId, rec } = insertIgRecord(ctx);
          if (!rec) continue;

          const setVal = (col, v) => {
            if (v !== undefined && v !== null && v !== "") {
              try {
                ctx.model.setValue(rec, col, v);
              } catch (_) {}
            }
          };

          setVal("OBJECT_TYPE", o.objectType || "CUSTOMER");
          setVal("OBJECT_CODE", o.objectCode || "");
          setVal("INCLUDE_FLAG", o.includeFlag || "Y");
          setVal("QUOTA_QTY", o.quotaQty !== null && o.quotaQty !== undefined ? String(o.quotaQty) : "");
          setVal("DESCRIPTION", o.description || "");

          report.pobInserted++;

          if (o.objectCode || o.objectName) {
            // Chờ Cascading LOV OBJECT_ID cập nhật theo OBJECT_TYPE rồi tìm theo Tên trước, Mã sau
            await sleep(350);
            if (autoLookupLov) {
              const lovRes = await tryAutoPickLovCell(
                ctx,
                "Ig_Pob",
                recId,
                "OBJECT_ID",
                COL_EDITOR_IDS.OBJECT_ID,
                o.objectName || "",
                o.objectCode || ""
              );
              if (lovRes.picked) {
                report.lovPicked++;
              } else {
                report.manualLovNeeded.push({
                  grid: "Ig_Pob (Đối tượng)",
                  code: o.objectCode || "",
                  name: o.objectName || "",
                  reason: lovRes.reason || "",
                });
              }
            } else {
              report.manualLovNeeded.push({
                grid: "Ig_Pob (Đối tượng)",
                code: o.objectCode || "",
                name: o.objectName || "",
              });
            }
          }
        }
      }
    }

    return report;
  }

  // Điền từ JSON do Claude / Gemini Pro sinh ra (Bước 2: Sản phẩm của bậc Ig_Pit)
  async function fillCtkmAiPit(payload) {
    assertCtkmPage();
    const { items = [], autoLookupLov = true } = payload || {};
    if (!Array.isArray(items) || items.length === 0) {
      throw new Error("JSON không có danh sách sản phẩm (items) nào.");
    }

    const currentPdeId = document.getElementById("P15020310201_V_PDE_ID")?.value;
    if (!currentPdeId) {
      throw new Error(
        "Chưa chọn bậc đã lưu! Hãy bấm 'Lưu' trên ERP, sau đó click chọn 1 bậc ở bảng 'Bậc điều kiện → kết quả' rồi thử lại."
      );
    }

    const ctx = getIgContext("Ig_Pit");
    if (!ctx) throw new Error("Không tìm thấy bảng Ig_Pit trên trang.");

    const report = { pdeId: currentPdeId, pitInserted: 0, lovPicked: 0, manualLovNeeded: [] };

    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const { recId, rec } = insertIgRecord(ctx);
      if (!rec) continue;

      const setVal = (col, v) => {
        if (v !== undefined && v !== null && v !== "") {
          try {
            ctx.model.setValue(rec, col, v);
          } catch (_) {}
        }
      };

      setVal("PDE_ID", currentPdeId);
      setVal("TYPE", it.role || "C");
      if (it.uom) setVal("UOM_CODE", matchSelectOption(COL_EDITOR_IDS.UOM_CODE, it.uom));
      setVal("APPLY_QUANTITY", it.applyQty !== null && it.applyQty !== undefined ? String(it.applyQty) : "");
      setVal("MAX_QUANTITY", it.maxQty !== null && it.maxQty !== undefined ? String(it.maxQty) : "");
      setVal("PRIORITY", it.priority !== null && it.priority !== undefined ? String(it.priority) : "");

      report.pitInserted++;

      if (it.skuCode || it.skuName) {
        if (autoLookupLov) {
          const lovRes = await resolveGsPopupLovCell(
            ctx,
            recId,
            rec,
            "IIT_ID",
            it.skuCode || "",
            it.skuName || ""
          );
          if (lovRes.picked) {
            report.lovPicked++;
          } else {
            report.manualLovNeeded.push({
              grid: "Ig_Pit (SKU)",
              code: it.skuCode || "",
              name: it.skuName || "",
              reason: lovRes.reason || "",
            });
          }
        } else {
          report.manualLovNeeded.push({
            grid: "Ig_Pit (SKU)",
            code: it.skuCode || "",
            name: it.skuName || "",
          });
        }
      }
    }

    return report;
  }

  // ===================== CHỨNG TỪ (PAGE 12080110203 + CR_DST + AUTO FILE + ĐỔI NHÓM QUYỀN) =====================

  function assertChungTuPage() {
    const pageId = document.getElementById("pFlowStepId")?.value;
    if (pageId !== "12080110203") {
      throw new Error(
        `Trang hiện tại là Page ${pageId || "?"}. Hãy mở trang "Lập phiếu hạch toán" (Page 12080110203).`
      );
    }
  }

  function getSessionIdFromUrl() {
    const m = window.location.href.match(/[?&]session=(\d+)/i);
    if (m) return m[1];
    return document.getElementById("pInstance")?.value || "";
  }

  function navigateToRolePicker() {
    const session = getSessionIdFromUrl();
    if (!session) throw new Error("Không lấy được mã session từ trang ERP hiện tại.");
    window.location.href = `https://tnc.erp100.vn/ords/r/tnc/erp/ch%E1%BB%8Dn-nh%C3%B3m-quy%E1%BB%81n?session=${session}`;
    return { navigating: true };
  }

  function selectRoleGroup(payload) {
    const targetName = (payload?.branchName || "").trim();
    if (!targetName) throw new Error("Thiếu tên nhóm quyền cần chọn.");

    const targetNorm = normText(targetName);
    // Quét tất cả thẻ/card/link có thể click trên trang Chọn nhóm quyền
    const candidates = Array.from(
      document.querySelectorAll("a, .t-Card, .a-CardView-item, [onclick], [role='button'], div")
    ).filter((el) => {
      if (!isVisible(el)) return false;
      const t = normText(el.textContent);
      return t.includes(targetNorm) && t.length < targetNorm.length + 120;
    });

    // Ưu tiên phần tử con nhỏ nhất (chính xác thẻ card/link nhất)
    candidates.sort((a, b) => a.textContent.length - b.textContent.length);
    const hit = candidates[0];
    if (!hit) {
      throw new Error(`Không tìm thấy nhóm quyền "${targetName}" trên màn hình Chọn nhóm quyền.`);
    }

    const clickable = hit.querySelector("a") || hit.closest("a") || hit;
    clickable.click();
    return { clicked: true, matchedText: cleanText(hit.textContent).slice(0, 80) };
  }

  function openLapPhieuHachToan() {
    const pageId = document.getElementById("pFlowStepId")?.value;
    if (pageId === "12080110203") {
      const existingJheId = document.getElementById("P12080110203_JHE_ID")?.value?.trim();
      if (!existingJheId) return { alreadyReady: true };
      const addBtn = document.getElementById("Btn_Add");
      if (addBtn && isVisible(addBtn)) {
        addBtn.click();
        return { clickedNew: true };
      }
    }
    const session = getSessionIdFromUrl();
    if (!session) throw new Error("Không lấy được mã session.");
    window.location.href = `https://tnc.erp100.vn/ords/r/tnc/k%E1%BA%BF-to%C3%A1n-t%E1%BB%95ng-h%E1%BB%A3p/l%E1%BA%ADp-phi%E1%BA%BFu-h%E1%BA%A1ch-to%C3%A1n?session=${session}`;
    return { navigating: true };
  }

  function fillChungTuHeaderAndSave(payload) {
    assertChungTuPage();
    const h = payload?.header || {};
    const headerMap = {
      P12080110203_JES_ID: h.jesId || "8965",
      P12080110203_GL_DATE: h.glDate,
      P12080110203_DOC_DATE: h.docDate,
      P12080110203_DOC_NUMBER: h.docNumber,
      P12080110203_DESCRIPTION: h.description,
      P12080110203_CURRENCY_CODE: h.currencyCode || "VND",
      P12080110203_EXCHANGE_RATE: h.exchangeRate || "1",
    };

    let headerFilled = 0;
    Object.entries(headerMap).forEach(([id, val]) => {
      if (val !== undefined && val !== null && val !== "") {
        if (writeApexItem(id, { value: String(val) })) {
          headerFilled++;
        }
      }
    });

    if (payload?.autoSave !== false) {
      const saveBtn =
        document.getElementById("Btn_Save") ||
        Array.from(document.querySelectorAll("button")).find(
          (b) => isVisible(b) && cleanText(b.textContent) === "Lưu"
        );
      if (!saveBtn) throw new Error("Không tìm thấy nút Lưu (Btn_Save).");
      saveBtn.click();
    }

    return { headerFilled, savedClicked: payload?.autoSave !== false };
  }

  function getIgRowCount(regionId) {
    try {
      const region = window.apex?.region?.(regionId);
      const model = region?.widget?.()?.interactiveGrid?.("getViews", "grid")?.model;
      return model ? model.getTotalRecords() : 0;
    } catch (_) {
      return 0;
    }
  }

  function findDstCardForInput(inp, crDst) {
    let el = inp.parentElement;
    let best = null;
    while (el && el !== crDst) {
      if (el.querySelectorAll('input[name^="f"]').length > 1) break;
      const txt = cleanText(el.textContent).replace(/\bThêm\b/gi, "").trim();
      if (txt.length >= 3) {
        best = el;
        if (/\d+\s*[-–]\s*\S/.test(txt)) return el;
      }
      // Dự phòng nếu tiêu đề nằm ở phần tử anh em (previousElementSibling) ngay trên ô input
      const prev = el.previousElementSibling;
      if (prev && /\d+\s*[-–]\s*\S/.test(cleanText(prev.textContent))) {
        return prev;
      }
      el = el.parentElement;
    }
    return best;
  }

  function extractDstCleanName(rawText) {
    // Nếu thẻ có dòng phụ như "Bộ phận Nhà hàng DINK Beer Pub 39 - CP ban nhạc", trích từ phần "39 - ..."
    const m = rawText.match(/\d+\s*[-–]\s*(.+)$/);
    if (m) return m[1].trim();
    return rawText.replace(/^\d+\s*[-–]\s*/, "").trim();
  }

  async function addChungTuDstLines(payload) {
    assertChungTuPage();
    const lines = Array.isArray(payload?.lines) ? payload.lines : [];
    const jheId = document.getElementById("P12080110203_JHE_ID")?.value?.trim();
    if (!jheId) {
      throw new Error("Phiếu chưa được lưu (chưa có JHE_ID) nên chưa mở Danh sách nghiệp vụ.");
    }

    const searchInput = document.getElementById("P12080110203_P_SEARCH_DST");
    const crDst = document.getElementById("Cr_Dst");
    if (!crDst) {
      throw new Error("Không tìm thấy vùng 'Danh sách nghiệp vụ' (#Cr_Dst).");
    }

    const report = { added: 0, notFound: [] };

    for (let i = 0; i < lines.length; i++) {
      const ln = lines[i];
      const keyword = String(ln.dstSearch || "").trim();
      const amount = ln.amount !== undefined && ln.amount !== null ? String(ln.amount) : "";
      if (!amount) continue;

      const findMatchingF41 = () => {
        const f41Inputs = Array.from(crDst.querySelectorAll('input[name^="f"]')).filter(isVisible);
        if (f41Inputs.length === 0) return null;
        if (f41Inputs.length === 1) return f41Inputs[0];
        if (!keyword) return f41Inputs[0];

        const kwNorm = normText(keyword);
        const kwShort = kwNorm.replace(/^cp\s+/, "").trim();
        const matchesKw = (t) => t.includes(kwNorm) || (kwShort.length >= 3 && t.includes(kwShort));

        // Cách 1: Tìm đúng phần tử tiêu đề chứa từ khóa (giống scanAllDstList), rồi lấy ô input[name^="f"] nằm ngay dưới nó theo tọa độ Y
        const labelEls = Array.from(
          crDst.querySelectorAll("div, span, p, td, label, h3, h4, li, a")
        ).filter((el) => {
          if (!isVisible(el)) return false;
          if (el.querySelector('input[name^="f"]')) return false;
          const t = normText(el.textContent);
          return matchesKw(t) && t.length < 140;
        });

        // Ưu tiên phần tử chữ ngắn nhất (chính xác nhất)
        labelEls.sort((a, b) => a.textContent.length - b.textContent.length);
        for (const lbl of labelEls) {
          const lblRect = lbl.getBoundingClientRect();
          let bestInp = null;
          let bestDy = Infinity;
          f41Inputs.forEach((inp) => {
            const dy = inp.getBoundingClientRect().top - lblRect.top;
            if (dy >= -15 && dy <= 110 && dy < bestDy) {
              bestDy = dy;
              bestInp = inp;
            }
          });
          if (bestInp) return bestInp;
        }

        // Cách 2 (dự phòng): findDstCardForInput
        return (
          f41Inputs.find((inp) => {
            const card = findDstCardForInput(inp, crDst);
            return card && matchesKw(normText(card.textContent));
          }) || null
        );
      };

      // 0. Kiểm tra ngay trên trang hiện tại của #Cr_Dst trước (nếu đã thấy luôn như 39 - CP ban nhạc thì không cần search!)
      let targetInput = findMatchingF41();

      // 1. Nếu chưa có trên trang hiện tại, gõ từ khóa vào ô tìm kiếm & chờ tối đa 2.5s
      if (!targetInput && searchInput && keyword) {
        writeApexItem("P12080110203_P_SEARCH_DST", { value: keyword });
        searchInput.focus();
        searchInput.value = keyword;
        searchInput.dispatchEvent(new Event("input", { bubbles: true }));
        searchInput.dispatchEvent(new Event("change", { bubbles: true }));
        searchInput.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", keyCode: 13, which: 13, bubbles: true }));
        searchInput.dispatchEvent(new KeyboardEvent("keyup", { key: "Enter", keyCode: 13, which: 13, bubbles: true }));

        const searchDeadline = Date.now() + 2500;
        await sleep(450);
        while (Date.now() < searchDeadline) {
          targetInput = findMatchingF41();
          if (targetInput) break;
          await sleep(250);
        }
      }

      // 2. Dự phòng: xóa search -> chờ danh sách nạp lại -> quay về Trang 1 và lật từng trang tìm đúng nghiệp vụ
      if (!targetInput && keyword) {
        if (searchInput && searchInput.value) {
          writeApexItem("P12080110203_P_SEARCH_DST", { value: "" });
          searchInput.value = "";
          searchInput.dispatchEvent(new Event("input", { bubbles: true }));
          searchInput.dispatchEvent(new Event("change", { bubbles: true }));
          searchInput.dispatchEvent(new KeyboardEvent("keyup", { key: "Enter", keyCode: 13, bubbles: true }));
          const reloadDl = Date.now() + 2500;
          await sleep(500);
          while (Date.now() < reloadDl) {
            if (crDst.querySelectorAll('input[name^="f"]').length > 0) break;
            await sleep(250);
          }
        }
        const getBtnLabel = (b) =>
          normText(b.textContent || b.getAttribute("title") || b.getAttribute("aria-label") || "");
        for (let back = 0; back < 15; back++) {
          const prevBtn = Array.from(crDst.querySelectorAll("button.a-TMV-pageButton, button")).find(
            (b) => isVisible(b) && !b.disabled && getBtnLabel(b).includes("truoc")
          );
          if (!prevBtn) break;
          const beforeSig = (crDst.innerText || "").slice(0, 180);
          prevBtn.click();
          const dl = Date.now() + 2000;
          while (Date.now() < dl) {
            await sleep(200);
            if ((crDst.innerText || "").slice(0, 180) !== beforeSig) break;
          }
        }
        for (let page = 0; page < 15; page++) {
          targetInput = findMatchingF41();
          if (targetInput) break;
          const nextBtn = Array.from(crDst.querySelectorAll("button.a-TMV-pageButton, button")).find(
            (b) => isVisible(b) && !b.disabled && getBtnLabel(b).includes("sau")
          );
          if (!nextBtn) break;
          const beforeSig = (crDst.innerText || "").slice(0, 180);
          nextBtn.click();
          const dl = Date.now() + 2000;
          while (Date.now() < dl) {
            await sleep(200);
            if ((crDst.innerText || "").slice(0, 180) !== beforeSig) break;
          }
        }
      }

      if (!targetInput) {
        report.notFound.push({ line: i + 1, dstSearch: keyword, description: ln.description || "", amount });
        continue;
      }

      const beforeCount = getIgRowCount("Ig_Jli");

      // 3. Nhập số tiền và nhấn Enter (cả native lẫn apex.jQuery) + chờ tối đa 2s cho dòng mới xuất hiện trên Ig_Jli
      targetInput.scrollIntoView({ block: "nearest" });
      targetInput.focus();
      targetInput.value = amount;
      targetInput.dispatchEvent(new Event("input", { bubbles: true }));
      targetInput.dispatchEvent(new Event("change", { bubbles: true }));
      targetInput.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", keyCode: 13, which: 13, bubbles: true }));
      targetInput.dispatchEvent(new KeyboardEvent("keypress", { key: "Enter", keyCode: 13, which: 13, bubbles: true }));
      targetInput.dispatchEvent(new KeyboardEvent("keyup", { key: "Enter", keyCode: 13, which: 13, bubbles: true }));
      try {
        const $ = window.apex?.jQuery || window.jQuery;
        if ($) {
          $(targetInput).trigger("input").trigger("change");
          $(targetInput).trigger($.Event("keydown", { which: 13, keyCode: 13 }));
          $(targetInput).trigger($.Event("keypress", { which: 13, keyCode: 13 }));
        }
      } catch (_) {}

      const addDeadline = Date.now() + 2000;
      while (Date.now() < addDeadline) {
        await sleep(300);
        if (getIgRowCount("Ig_Jli") > beforeCount) break;
      }

      // Dự phòng: nếu Enter chưa đẩy sang Ig_Jli thì tìm nút #add_dst ngang hàng (theo tọa độ Y) với targetInput để bấm
      if (getIgRowCount("Ig_Jli") <= beforeCount) {
        const inpRect = targetInput.getBoundingClientRect();
        const allAddBtns = Array.from(crDst.querySelectorAll("button#add_dst, button.btn_quick_add, button")).filter(
          (b) => isVisible(b) && !b.classList.contains("a-TMV-pageButton")
        );
        let bestBtn = null;
        let bestDy = Infinity;
        allAddBtns.forEach((b) => {
          const dy = Math.abs(b.getBoundingClientRect().top - inpRect.top);
          if (dy < 45 && dy < bestDy) {
            bestDy = dy;
            bestBtn = b;
          }
        });
        if (bestBtn) {
          bestBtn.click();
          const btnDeadline = Date.now() + 2000;
          while (Date.now() < btnDeadline) {
            await sleep(300);
            if (getIgRowCount("Ig_Jli") > beforeCount) break;
          }
        }
      }

      report.added++;
    }

    // Xóa bộ lọc tìm kiếm cho sạch
    if (searchInput) {
      searchInput.value = "";
      searchInput.dispatchEvent(new Event("input", { bubbles: true }));
    }

    // Chờ Ig_Jli nạp xong toàn bộ các dòng vừa thêm, rồi đồng bộ Diễn giải ở Header xuống TẤT CẢ các dòng
    await sleep(600);
    const headerDesc = document.getElementById("P12080110203_DESCRIPTION")?.value?.trim() || "";
    if (headerDesc && report.added > 0) {
      try {
        const ctx = getIgContext("Ig_Jli");
        if (ctx) {
          ctx.model.forEach((r) => {
            const meta = ctx.model.getRecordMetadata(ctx.model.getRecordId(r));
            if (!meta?.deleted) {
              ctx.model.setValue(r, "DESCRIPTION", headerDesc);
            }
          });
        }
      } catch (_) {}
    }

    return report;
  }

  async function scanAllDstList() {
    assertChungTuPage();
    const crDst = document.getElementById("Cr_Dst");
    if (!crDst) {
      throw new Error("Không thấy bảng 'Danh sách nghiệp vụ' (#Cr_Dst). Hãy mở 1 phiếu đã lưu (Đang lập) trước.");
    }

    // Xóa ô tìm kiếm để quét đủ toàn bộ
    const searchInput = document.getElementById("P12080110203_P_SEARCH_DST");
    if (searchInput && searchInput.value) {
      searchInput.value = "";
      searchInput.dispatchEvent(new Event("input", { bubbles: true }));
      searchInput.dispatchEvent(new Event("change", { bubbles: true }));
      await sleep(700);
    }

    const getBtnLabel = (b) =>
      normText(b.textContent || b.getAttribute("title") || b.getAttribute("aria-label") || "");

    // Quay về trang đầu nếu nút "Trước" đang bật
    for (let back = 0; back < 25; back++) {
      const prevBtn = Array.from(crDst.querySelectorAll("button.a-TMV-pageButton, button")).find(
        (b) => isVisible(b) && !b.disabled && getBtnLabel(b).includes("truoc")
      );
      if (!prevBtn) break;
      const beforeSig = (crDst.innerText || "").slice(0, 180);
      prevBtn.click();
      const dl = Date.now() + 2000;
      while (Date.now() < dl) {
        await sleep(200);
        if ((crDst.innerText || "").slice(0, 180) !== beforeSig) break;
      }
      await sleep(200);
    }

    const seen = new Map();
    const collectCurrentPage = () => {
      let added = 0;
      const addItem = (raw) => {
        const cleanedRaw = cleanText(raw).replace(/\s*Thêm\s*$/i, "").trim();
        const cleanName = extractDstCleanName(cleanedRaw);
        // Bỏ qua bộ đếm phân trang dạng "1 - 30" (phải có ít nhất 2 chữ cái)
        if (!/[a-zA-ZÀ-ỹ]{2,}/.test(cleanName)) return;
        const key = normText(cleanName);
        if (key && !seen.has(key)) {
          seen.set(key, { raw: cleanedRaw, cleanName });
          added++;
        }
      };

      // Cách 1: Quét trực tiếp các phần tử text dạng "39 - CP ban nhạc" trong #Cr_Dst (không phụ thuộc cấu trúc bọc input)
      Array.from(crDst.querySelectorAll("div, span, p, td, label, h3, h4, li, a")).forEach((el) => {
        if (!isVisible(el)) return;
        if (el.querySelector('input[name^="f"]')) return;
        const txt = cleanText(el.textContent);
        if (/^\d+\s*[-–]\s*\S/.test(txt) && txt.length < 140) {
          addItem(txt);
        }
      });

      // Cách 2 (dự phòng): Tách theo từng dòng innerText của #Cr_Dst
      if (added === 0) {
        (crDst.innerText || "").split(/\r?\n/).forEach((line) => {
          const txt = cleanText(line);
          if (/^\d+\s*[-–]\s*\S/.test(txt) && txt.length < 140) {
            addItem(txt);
          }
        });
      }

      return added;
    };

    collectCurrentPage();
    for (let page = 0; page < 30; page++) {
      const nextBtn = Array.from(crDst.querySelectorAll("button.a-TMV-pageButton, button")).find(
        (b) => isVisible(b) && !b.disabled && getBtnLabel(b).includes("sau")
      );
      if (!nextBtn) break;
      const beforeSig = (crDst.innerText || "").slice(0, 180);
      nextBtn.click();
      // Chờ tối đa 2.5s để trang sau tải xong nội dung mới
      const pageDeadline = Date.now() + 2500;
      while (Date.now() < pageDeadline) {
        await sleep(250);
        if ((crDst.innerText || "").slice(0, 180) !== beforeSig) break;
      }
      await sleep(250);
      const newlyAdded = collectCurrentPage();
      if (newlyAdded === 0) break;
    }

    return {
      total: seen.size,
      items: Array.from(seen.values()),
    };
  }

  async function openAndUploadChungTuFiles(payload) {
    const rawFiles = payload?.files || [];
    if (!Array.isArray(rawFiles) || rawFiles.length === 0) {
      return { uploadedCount: 0, skipped: true };
    }

    // Kiểm tra xem hộp Modal Đính kèm đã mở sẵn chưa; nếu chưa thì tự mở cột phải & bấm "File đính kèm"
    let hasModalOpen = Array.from(document.querySelectorAll(".ui-dialog iframe")).some(isVisible);
    if (!hasModalOpen) {
      const rightToggle = document.getElementById("t_Button_rightControlButton");
      if (rightToggle && !rightToggle.classList.contains("is-active")) {
        rightToggle.click();
        await sleep(350);
      }

      // Tìm nút/link/thẻ 'File đính kèm' ở cột phải (.t-Body-actions / #Pi_Rc / toàn trang)
      const candidates = Array.from(
        document.querySelectorAll(
          ".t-Body-actions a, .t-Body-actions button, .t-Body-actions li, .t-Body-actions div, #Pi_Rc a, #Pi_Rc button, #Pi_Rc li, #Pi_Rc div, a, button"
        )
      ).filter((el) => {
        if (!isVisible(el)) return false;
        const t = normText(el.textContent);
        return t.includes("file dinh kem") && t.length < 35;
      });
      candidates.sort((a, b) => a.textContent.length - b.textContent.length);
      const attachTrigger = candidates[0];

      if (!attachTrigger) {
        throw new Error("Không tìm thấy nút 'File đính kèm' ở cột bên phải.");
      }

      const clickable = attachTrigger.closest("a, button") || attachTrigger.querySelector("a, button") || attachTrigger;
      clickable.click();

      // Chờ tối đa 5.5 giây để Modal 11009910206 tải xong VÀ dựng xong ô <input type="file">
      const deadline = Date.now() + 5500;
      while (Date.now() < deadline) {
        const iframes = Array.from(document.querySelectorAll(".ui-dialog iframe")).filter(isVisible);
        if (iframes.length > 0) {
          try {
            const cw = iframes[iframes.length - 1].contentWindow;
            if (cw?.document?.querySelector('input[type="file"]')) {
              hasModalOpen = true;
              break;
            }
          } catch (_) {}
        }
        await sleep(250);
      }
      await sleep(250);
    }

    return await uploadChungTuFiles(payload);
  }

  async function fillChungTu(payload) {
    assertChungTuPage();
    const { data, autoLookupLov = true } = payload || {};
    if (!data) throw new Error("Thiếu dữ liệu JSON chứng từ.");

    const report = {
      headerFilled: 0,
      linesInserted: 0,
      lovPicked: 0,
      manualLovNeeded: [],
    };

    // 1. Header
    const h = data.header || {};
    const headerMap = {
      P12080110203_JES_ID: h.jesId,
      P12080110203_GL_DATE: h.glDate,
      P12080110203_DOC_DATE: h.docDate,
      P12080110203_DOC_NUMBER: h.docNumber,
      P12080110203_DESCRIPTION: h.description,
      P12080110203_CURRENCY_CODE: h.currencyCode,
      P12080110203_EXCHANGE_RATE: h.exchangeRate,
    };

    Object.entries(headerMap).forEach(([id, val]) => {
      if (val !== undefined && val !== null && val !== "") {
        if (writeApexItem(id, { value: String(val) })) {
          report.headerFilled++;
        }
      }
    });

    // 2. Lines -> Ig_Jli
    const lines = Array.isArray(data.lines) ? data.lines : [];
    if (lines.length > 0) {
      const ctx = getIgContext("Ig_Jli");
      if (ctx) {
        for (let i = 0; i < lines.length; i++) {
          const ln = lines[i];
          const { recId, rec } = insertIgRecord(ctx);
          if (!rec) continue;

          const setVal = (col, v) => {
            if (v !== undefined && v !== null && v !== "") {
              try {
                ctx.model.setValue(rec, col, v);
              } catch (_) {}
            }
          };

          setVal("DESCRIPTION", ln.description || h.description || "");
          if (ln.amount !== undefined && ln.amount !== null && ln.amount !== "") {
            setVal("AMOUNT", String(ln.amount));
          }
          setVal("LINE_TYPE", ln.lineType || "I");
          report.linesInserted++;

          // Tự tra các cột POPUP_KEY_LOV (TK nợ, MPT nợ, TK có, MPT có) nếu JSON có cung cấp
          const lovFields = [
            { col: "ACO_ID_DR", label: "TK nợ", val: ln.tkNo },
            { col: "ADI_ID_DR", label: "MPT nợ", val: ln.mptNo },
            { col: "ACO_ID_CR", label: "TK có", val: ln.tkCo },
            { col: "ADI_ID_CR", label: "MPT có", val: ln.mptCo },
          ];

          for (const lf of lovFields) {
            if (!lf.val) continue;
            if (autoLookupLov) {
              const res = await tryAutoPickLovCell(
                ctx,
                "Ig_Jli",
                recId,
                lf.col,
                COL_EDITOR_IDS[lf.col],
                String(lf.val),
                ""
              );
              if (res.picked) {
                report.lovPicked++;
              } else {
                report.manualLovNeeded.push({
                  grid: `Ig_Jli dòng ${i + 1} (${lf.label})`,
                  code: String(lf.val),
                  name: "",
                  reason: res.reason || "",
                });
              }
            } else {
              report.manualLovNeeded.push({
                grid: `Ig_Jli dòng ${i + 1} (${lf.label})`,
                code: String(lf.val),
                name: "",
              });
            }
          }
        }
      }
    }

    return report;
  }

  function base64ToFile(winCtor, fileObj) {
    const binStr = atob(fileObj.base64);
    const len = binStr.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binStr.charCodeAt(i);
    }
    const FileCtor = winCtor.File || window.File;
    return new FileCtor([bytes], fileObj.name, {
      type: fileObj.type || "application/octet-stream",
      lastModified: Date.now(),
    });
  }

  async function uploadChungTuFiles(payload) {
    const rawFiles = payload?.files || [];
    if (!Array.isArray(rawFiles) || rawFiles.length === 0) {
      throw new Error("Chưa chọn file ảnh/PDF nào ở Side Panel.");
    }

    // Tìm iframe Modal Đính kèm (ưu tiên Page 11009910206 hoặc bất kỳ modal đang mở có <input type="file">)
    const modalIframes = Array.from(document.querySelectorAll(".ui-dialog iframe")).filter(isVisible);
    let targetWin = null;
    let targetFileInput = null;

    for (let i = modalIframes.length - 1; i >= 0; i--) {
      try {
        const cw = modalIframes[i].contentWindow;
        const doc = cw?.document;
        if (!doc) continue;
        const pageId = doc.getElementById("pFlowStepId")?.value;
        const inputs = Array.from(doc.querySelectorAll('input[type="file"]'));
        if (inputs.length > 0) {
          targetWin = cw;
          targetFileInput = inputs.find(isVisible) || inputs[0];
          break;
        }
        if (pageId === "11009910206") {
          targetWin = cw;
        }
      } catch (_) {}
    }

    if (!targetWin) {
      throw new Error(
        "Chưa thấy cửa sổ 'Danh sách tập tin đính kèm' đang mở! Hãy mở hộp Đính kèm trên phiếu (trạng thái Đang lập) rồi bấm lại."
      );
    }

    // Nếu modal 11009910206 đang mở nhưng chưa hiện <input type="file">, thử kiểm tra nút "Tải lên / Thêm tệp"
    if (!targetFileInput) {
      const doc = targetWin.document;
      const uploadTrigger = Array.from(doc.querySelectorAll("button, a.t-Button, label")).find((el) => {
        if (!isVisible(el)) return false;
        const t = normText(el.textContent);
        return (
          t.includes("tai len") ||
          t.includes("them tep") ||
          t.includes("chon tep") ||
          t.includes("upload") ||
          t.includes("dinh kem") ||
          t === "them"
        );
      });

      if (uploadTrigger) {
        uploadTrigger.click();
        await sleep(600);
        // Kiểm tra lại cả modal hiện tại lẫn modal mới mở (nếu nút mở thêm popup con)
        const allIframes = Array.from(document.querySelectorAll(".ui-dialog iframe")).filter(isVisible);
        for (let i = allIframes.length - 1; i >= 0; i--) {
          try {
            const cw = allIframes[i].contentWindow;
            const inputs = Array.from(cw.document.querySelectorAll('input[type="file"]'));
            if (inputs.length > 0) {
              targetWin = cw;
              targetFileInput = inputs.find(isVisible) || inputs[0];
              break;
            }
          } catch (_) {}
        }
      }
    }

    if (!targetFileInput) {
      throw new Error(
        "Không tìm thấy ô chọn tệp (<input type='file'>) trong hộp Đính kèm. Kiểm tra xem phiếu có đang ở trạng thái 'Đang lập' (được phép tải tệp) không."
      );
    }

    const DataTransferCtor = targetWin.DataTransfer || window.DataTransfer;
    const dt = new DataTransferCtor();
    const filesToAssign = targetFileInput.multiple ? rawFiles : [rawFiles[0]];
    filesToAssign.forEach((f) => dt.items.add(base64ToFile(targetWin, f)));

    targetFileInput.files = dt.files;
    targetFileInput.dispatchEvent(new targetWin.Event("input", { bubbles: true }));
    targetFileInput.dispatchEvent(new targetWin.Event("change", { bubbles: true }));

    await sleep(450);

    // Nếu có nút xác nhận Tải lên / Lưu trong modal upload thì kiểm tra để thông báo
    const confirmBtn = Array.from(targetWin.document.querySelectorAll("button, a.t-Button")).find((b) => {
      if (!isVisible(b) || b.disabled) return false;
      const t = normText(b.textContent);
      return t === "tai len" || t === "upload" || t === "luu" || t === "xac nhan";
    });

    return {
      uploadedCount: filesToAssign.length,
      totalSelected: rawFiles.length,
      multipleSupported: Boolean(targetFileInput.multiple),
      hasConfirmButton: Boolean(confirmBtn),
      confirmButtonText: confirmBtn ? cleanText(confirmBtn.textContent) : null,
    };
  }

  // ===================== CHỨNG TỪ PHẢI TRẢ (PAGE 12010110202 - THUẬN NHĨ) =====================

  function assertPayablePage() {
    const pageId = document.getElementById("pFlowStepId")?.value;
    if (pageId !== "12010110202") {
      throw new Error(
        `Trang hiện tại là Page ${pageId || "?"}. Hãy mở trang "Nhập chứng từ phải trả" (Page 12010110202).`
      );
    }
  }

  function openChungTuTra() {
    const pageId = document.getElementById("pFlowStepId")?.value;
    if (pageId === "12010110202") {
      const existingJheId = document.getElementById("P12010110202_JHE_ID")?.value?.trim();
      if (!existingJheId) return { alreadyReady: true };
      const addBtn = document.getElementById("Btn_Add");
      if (addBtn && isVisible(addBtn)) {
        addBtn.click();
        return { clickedNew: true };
      }
    }
    const session = getSessionIdFromUrl();
    if (!session) throw new Error("Không lấy được mã session.");
    window.location.href = `https://tnc.erp100.vn/ords/r/tnc/k%E1%BA%BF-to%C3%A1n-thanh-to%C3%A1n/h%C3%B3a-%C4%91%C6%A1n-ph%E1%BA%A3i-tr%E1%BA%A3?session=${session}`;
    return { navigating: true };
  }

  async function tryPickVendorLov(vendorCode, vendorName) {
    const btn = document.getElementById("BTN_LOV_VEN");
    if (!btn) return { picked: false, reason: "Không thấy nút BTN_LOV_VEN" };

    btn.click();

    // Chờ tối đa 4s để modal iframe hoặc Popup LOV mở ra
    let modalDoc = null;
    const openDl = Date.now() + 4000;
    while (Date.now() < openDl) {
      const iframes = Array.from(document.querySelectorAll(".ui-dialog iframe")).filter(isVisible);
      if (iframes.length > 0) {
        try {
          const d = iframes[iframes.length - 1].contentWindow?.document;
          if (d && d.readyState === "complete" && d.querySelector("input[type='text'], input[type='search']")) {
            modalDoc = d;
            break;
          }
        } catch (_) {}
      }
      const inlinePop = Array.from(document.querySelectorAll(".a-PopupLOV-dialog, .gs-plov-pop.is-open")).find(isVisible);
      if (inlinePop) {
        modalDoc = inlinePop;
        break;
      }
      await sleep(250);
    }

    if (!modalDoc) return { picked: false, reason: "Không mở được hộp chọn Đối tượng" };

    const queries = [];
    if (vendorCode && String(vendorCode).trim()) queries.push(String(vendorCode).trim());
    if (vendorName && String(vendorName).trim()) {
      const vn = String(vendorName).trim();
      queries.push(vn);
      const noAccent = normText(vn);
      if (noAccent && noAccent !== vn.toLowerCase()) queries.push(noAccent);
    }
    for (const q of queries) {
      const searchBox = Array.from(
        modalDoc.querySelectorAll(".a-IRR-search-field, .a-GV-search, .a-PopupLOV-search, .gs-plov-q, input[type='search'], input[type='text']")
      ).find(isVisible);

      if (searchBox) {
        searchBox.focus();
        searchBox.value = q;
        searchBox.dispatchEvent(new Event("input", { bubbles: true }));
        searchBox.dispatchEvent(new Event("change", { bubbles: true }));
        searchBox.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", keyCode: 13, which: 13, bubbles: true }));
        searchBox.dispatchEvent(new KeyboardEvent("keyup", { key: "Enter", keyCode: 13, which: 13, bubbles: true }));

        const searchBtn = Array.from(modalDoc.querySelectorAll("button")).find((b) => {
          if (!isVisible(b)) return false;
          const t = normText(b.textContent);
          return t === "tim" || t === "tim kiem" || t === "go" || b.classList.contains("a-IRR-button--search");
        });
        if (searchBtn) searchBtn.click();
      }

      const qNorm = normText(q);
      const hitDl = Date.now() + 3000;
      await sleep(550);
      while (Date.now() < hitDl) {
        const rows = Array.from(
          modalDoc.querySelectorAll("tbody tr, .a-IconList-item, [role='option']")
        ).filter((r) => isVisible(r) && !r.querySelector("th"));

        const hit = rows.find((r) => normText(r.textContent).includes(qNorm));
        if (hit) {
          const targetEl = hit.querySelector("a, button") || hit.querySelector("td") || hit;
          const modalWin = modalDoc.defaultView || window;
          const Evt = modalWin.MouseEvent || MouseEvent;
          const r = targetEl.getBoundingClientRect();
          const opts = { bubbles: true, cancelable: true, clientX: r.left + 10, clientY: r.top + 10 };

          // Thử click đơn trước (nếu là link), sau đó bắn đủ chuỗi nhấp đúp (Modal IG P11009910201 chọn bằng dblclick!)
          targetEl.dispatchEvent(new Evt("mousedown", opts));
          targetEl.dispatchEvent(new Evt("mouseup", opts));
          targetEl.click();
          await sleep(150);
          if (!document.getElementById("P12010110202_V_VEN_NAME")?.value?.trim()) {
            targetEl.dispatchEvent(new Evt("mousedown", opts));
            targetEl.dispatchEvent(new Evt("mouseup", opts));
            targetEl.dispatchEvent(new Evt("click", opts));
            targetEl.dispatchEvent(new Evt("dblclick", opts));
            hit.dispatchEvent(new Evt("dblclick", opts));
            await sleep(550);
          }

          const vName = document.getElementById("P12010110202_V_VEN_NAME")?.value?.trim();
          if (vName) return { picked: true, vendorName: vName };
        }
        await sleep(250);
      }
    }

    return { picked: false, reason: `Chưa tự chọn được đối tượng "${vendorName || vendorCode}"` };
  }

  async function fillPayableHeader(payload) {
    assertPayablePage();
    const h = payload?.header || {};

    const headerMap = {
      P12010110202_JES_ID: h.jesId || "8959",
      P12010110202_PTE_ID: h.pteId || "1009",
      P12010110202_DOC_DATE: h.docDate,
      P12010110202_GL_DATE: h.glDate,
      P12010110202_INVOICE_NUMBER: h.invoiceNumber,
      P12010110202_SERIAL: h.serial,
      P12010110202_DESCRIPTION: h.description,
      P12010110202_CURRENCY_CODE: h.currencyCode || "VND",
    };

    let headerFilled = 0;
    Object.entries(headerMap).forEach(([id, val]) => {
      if (val !== undefined && val !== null && val !== "") {
        if (writeApexItem(id, { value: String(val) })) headerFilled++;
      }
    });

    let vendorPicked = Boolean(document.getElementById("P12010110202_V_VEN_NAME")?.value?.trim());
    let vendorReason = "";
    if (!vendorPicked && (h.vendorCode || h.vendorName)) {
      const vRes = await tryPickVendorLov(h.vendorCode || "", h.vendorName || "");
      vendorPicked = vRes.picked;
      vendorReason = vRes.reason || "";
    }

    return { headerFilled, vendorPicked, vendorReason };
  }

  async function fillPayableLines(payload) {
    assertPayablePage();
    const lines = Array.isArray(payload?.lines) ? payload.lines : [];
    if (lines.length === 0) return { inserted: 0, lovPicked: 0, manualLovNeeded: [] };

    const ctx = getIgContext("Ig_Jli");
    if (!ctx) throw new Error("Không tìm thấy bảng 'Chi tiết hóa đơn' (#Ig_Jli).");

    const headerDesc = document.getElementById("P12010110202_DESCRIPTION")?.value?.trim() || "";

    // Nếu bảng đang có sẵn 1 dòng trống mới tinh thì dùng luôn dòng đó cho line đầu tiên
    let reusableFirstRec = null;
    if (ctx.model.getTotalRecords() === 1) {
      ctx.model.forEach((r) => {
        const amt = ctx.model.getValue(r, "AMOUNT");
        const desc = ctx.model.getValue(r, "DESCRIPTION");
        if (!amt && !desc) reusableFirstRec = r;
      });
    }

    const report = { inserted: 0, lovPicked: 0, manualLovNeeded: [] };

    for (let i = 0; i < lines.length; i++) {
      const ln = lines[i];
      let rec = null;
      let recId = null;

      if (i === 0 && reusableFirstRec) {
        rec = reusableFirstRec;
        recId = ctx.model.getRecordId(rec);
      } else {
        const ins = insertIgRecord(ctx);
        rec = ins.rec;
        recId = ins.recId;
      }
      if (!rec) continue;

      const setVal = (col, v) => {
        if (v !== undefined && v !== null && v !== "") {
          try {
            ctx.model.setValue(rec, col, v);
          } catch (_) {}
        }
      };

      const qty = ln.quantity ?? 1;
      const amt = ln.amount !== undefined && ln.amount !== null ? String(ln.amount) : "";
      setVal("DESCRIPTION", ln.description || headerDesc);
      setVal("QUANTITY", String(qty));
      if (amt) {
        setVal("UNIT_PRICE", amt);
        setVal("AMOUNT", amt);
      }

      report.inserted++;

      // Dùng RESOLVE_MANY tích hợp sẵn của gsPopupLov cho TK Nợ (ACO_ID_DR) & Mã PT Nợ (ADI_ID_DR)
      if (ln.tkNo) {
        const tkRes = await resolveGsPopupLovCell(ctx, recId, rec, "ACO_ID_DR", String(ln.tkNo), "");
        if (tkRes.picked) {
          report.lovPicked++;
        } else {
          report.manualLovNeeded.push({
            grid: `Dòng ${i + 1} (TK Nợ)`,
            code: String(ln.tkNo),
            name: ln.branchLabel || "",
            reason: tkRes.reason || "",
          });
        }
      }

      const mptCode = ln.mptNo || "00000.1110";
      const mptRes = await resolveGsPopupLovCell(ctx, recId, rec, "ADI_ID_DR", String(mptCode), "");
      if (mptRes.picked) {
        report.lovPicked++;
      } else {
        report.manualLovNeeded.push({
          grid: `Dòng ${i + 1} (Mã PT Nợ)`,
          code: String(mptCode),
          name: "Chung.Công Ty Thuận Nhĩ",
          reason: mptRes.reason || "",
        });
      }
    }

    if (payload?.autoSave && report.manualLovNeeded.length === 0) {
      await sleep(300);
      const saveBtn =
        document.getElementById("Btn_Save") ||
        Array.from(document.querySelectorAll("button")).find(
          (b) => isVisible(b) && cleanText(b.textContent) === "Lưu"
        );
      if (saveBtn) saveBtn.click();
    }

    return report;
  }

  // ===================== INSPECTOR =====================

  function inspectFrame(win, isModal = false, modalTitle = "") {
    const doc = win.document;
    const apex = win.apex || null;
    const appId = doc.getElementById("pFlowId")?.value || null;
    const pageId = doc.getElementById("pFlowStepId")?.value || null;
    const itemMap = new Map();

    const collectItem = (id, el) => {
      if (!id && !el) return;
      const key = id || el.name || `anon_${itemMap.size}`;
      if (itemMap.has(key)) return;

      let apexItem = null;
      let itemType = null;
      let apexValue = null;
      let displayValue = null;

      if (apex && typeof apex.item === "function" && id) {
        try {
          const it = apex.item(id);
          if (it && it.node) {
            apexItem = it;
            itemType = it.item_type || null;
            const rawVal = it.getValue();
            apexValue = Array.isArray(rawVal) ? rawVal : String(rawVal ?? "");
            if (typeof it.displayValueFor === "function" && rawVal) {
              try {
                displayValue = it.displayValueFor(rawVal);
              } catch (_) {}
            }
          }
        } catch (_) {}
      }

      const node = el || apexItem?.node || (id ? doc.getElementById(id) : null);
      if (!node) return;

      const tagName = node.tagName?.toLowerCase() || "";
      const inputType = node.getAttribute?.("type") || "";
      if (inputType === "hidden" && !itemType) return;

      let options = undefined;
      if (tagName === "select") {
        options = Array.from(node.options)
          .slice(0, 30)
          .map((opt) => ({
            value: opt.value,
            text: cleanText(opt.textContent),
          }));
      }

      const wrapper = node.closest?.(".t-Form-fieldContainer");
      const isRequired =
        node.required ||
        node.getAttribute?.("aria-required") === "true" ||
        Boolean(wrapper?.classList.contains("is-required"));

      itemMap.set(key, {
        id: id || node.id || null,
        name: node.name || null,
        label: findLabel(doc, node),
        tagName,
        inputType: inputType || null,
        apexItemType: itemType,
        isPopupLov: Boolean(
          itemType === "POPUP_LOV" ||
            node.classList?.contains("apex-item-popup-lov") ||
            node.closest?.(".apex-item-group--popup-lov")
        ),
        required: isRequired,
        disabled: Boolean(node.disabled),
        readOnly: Boolean(node.readOnly),
        visible: isVisible(node),
        value: apexValue !== null ? apexValue : node.value ?? null,
        displayValue: displayValue && displayValue !== apexValue ? displayValue : undefined,
        options,
      });
    };

    if (apex?.page?.forEachPageItem) {
      try {
        apex.page.forEachPageItem((el, name) => collectItem(name || el?.id, el));
      } catch (_) {}
    }

    doc.querySelectorAll("input, select, textarea").forEach((el) => {
      if (
        el.id?.startsWith("p_") ||
        ["pFlowId", "pFlowStepId", "pInstance", "pPageSubmissionId", "pSalt"].includes(el.id)
      ) {
        return;
      }
      collectItem(el.id, el);
    });

    const fileInputs = Array.from(doc.querySelectorAll('input[type="file"]')).map((el) => ({
      id: el.id || null,
      name: el.name || null,
      label: findLabel(doc, el),
      accept: el.accept || null,
      multiple: Boolean(el.multiple),
      visible: isVisible(el),
    }));

    const regions = [];
    const seenRegions = new Set();

    doc.querySelectorAll(".t-Region, .a-IG, [data-region-id]").forEach((regEl) => {
      const regionId = regEl.id || regEl.getAttribute("data-region-id");
      if (!regionId || seenRegions.has(regionId)) return;
      seenRegions.add(regionId);

      const titleEl = regEl.querySelector(".t-Region-title, .a-IG-title, h2, h3");
      const title = cleanText(titleEl?.textContent || "");

      let apexRegionType = null;
      let igInfo = null;

      if (apex && typeof apex.region === "function") {
        try {
          const region = apex.region(regionId);
          if (region) {
            apexRegionType = region.type || null;
            if (region.type === "InteractiveGrid" && typeof region.widget === "function") {
              const igWidget = region.widget();
              const gridView = igWidget?.interactiveGrid?.("getViews", "grid");
              const model = gridView?.model;
              const config = igWidget?.interactiveGrid?.("option", "config");
              const columns = [];
              if (config?.columns) {
                config.columns.forEach((col) => {
                  columns.push({
                    name: col.name,
                    heading: cleanText(col.heading?.heading || col.name),
                    type: col.type || null,
                    isRequired: Boolean(col.validation?.required),
                    isReadOnly: Boolean(col.isReadOnly),
                    isHidden: Boolean(col.defaultGridColumnOptions?.noHeaderActivate === false && col.hidden),
                  });
                });
              }
              igInfo = {
                editable: Boolean(config?.editable),
                rowCount: model ? model.getTotalRecords() : null,
                columns,
              };
            }
          }
        } catch (_) {}
      }

      if (title || apexRegionType || igInfo) {
        regions.push({
          id: regionId,
          title,
          type: apexRegionType || (regEl.classList.contains("a-IG") ? "InteractiveGrid" : "Region"),
          interactiveGrid: igInfo,
        });
      }
    });

    const buttons = Array.from(
      doc.querySelectorAll("button, a.t-Button, input[type='button'], input[type='submit']")
    )
      .filter((el) => isVisible(el))
      .map((el) => ({
        id: el.id || null,
        text: cleanText(el.textContent || el.value || el.getAttribute("title") || el.getAttribute("aria-label")),
        classes: el.className ? String(el.className).slice(0, 120) : "",
        disabled: Boolean(el.disabled),
        dataAction: el.getAttribute("data-action") || null,
      }))
      .filter((b) => b.text || b.id || b.dataAction);

    const tabs = Array.from(doc.querySelectorAll(".t-Tabs-link, [role='tab']"))
      .filter((el) => isVisible(el))
      .map((el) => ({
        id: el.id || null,
        text: cleanText(el.textContent),
        active:
          el.getAttribute("aria-selected") === "true" ||
          Boolean(el.closest(".t-Tabs-item")?.classList.contains("is-active")),
      }));

    // 6. Scan visible LOV / gs-plov overlays & related window globals
    const lovOverlays = [];
    const seenOverlays = new Set();
    doc
      .querySelectorAll(
        '[class*="plov"], [class*="PopupLOV"], .ui-dialog, [role="dialog"], [role="listbox"]'
      )
      .forEach((el) => {
        if (!isVisible(el)) return;
        const cls = String(el.className || "");
        // Bỏ qua các nút nhỏ hoặc input wrapper nhỏ, chỉ lấy container popup/list
        const rect = el.getBoundingClientRect();
        if (rect.width < 120 || rect.height < 60) return;
        const key = `${el.tagName}|${el.id}|${cls.slice(0, 80)}`;
        if (seenOverlays.has(key)) return;
        seenOverlays.add(key);

        const inputs = Array.from(el.querySelectorAll("input, textarea")).map((inp) => ({
          id: inp.id || null,
          type: inp.type || null,
          placeholder: inp.placeholder || null,
          classes: String(inp.className || "").slice(0, 120),
          value: inp.value || "",
        }));

        const sampleRows = Array.from(
          el.querySelectorAll("tbody tr, li, [role='option'], .a-IconList-item, [class*='item'], [class*='row']")
        )
          .filter(isVisible)
          .slice(0, 6)
          .map((r) => ({
            tag: r.tagName.toLowerCase(),
            classes: String(r.className || "").slice(0, 120),
            text: cleanText(r.textContent).slice(0, 120),
          }));

        lovOverlays.push({
          tag: el.tagName.toLowerCase(),
          id: el.id || null,
          classes: cls.slice(0, 180),
          rect: { w: Math.round(rect.width), h: Math.round(rect.height) },
          inputs,
          sampleRows,
        });
      });

    const lovGlobals = Object.keys(win).filter((k) => /plov|gslov|popuplov/i.test(k));

    return {
      isModal,
      modalTitle: modalTitle || undefined,
      url: win.location.href.replace(/session=\d+/, "session=REDACTED"),
      title: cleanText(doc.title),
      appId,
      pageId,
      apexVersion: apex?.version || null,
      summary: {
        itemsCount: itemMap.size,
        interactiveGridsCount: regions.filter((r) => r.interactiveGrid).length,
        regionsCount: regions.length,
        buttonsCount: buttons.length,
        fileInputsCount: fileInputs.length,
        lovOverlaysCount: lovOverlays.length,
      },
      lovGlobals,
      lovOverlays,
      items: Array.from(itemMap.values()),
      fileInputs,
      regions,
      tabs,
      buttons,
    };
  }

  function inspectAll() {
    const mainFrame = inspectFrame(window, false);
    const modals = [];
    document.querySelectorAll("iframe").forEach((iframe) => {
      try {
        if (!isVisible(iframe)) return;
        const cw = iframe.contentWindow;
        if (!cw || !cw.document) return;
        const dialog = iframe.closest(".ui-dialog");
        const modalTitle = cleanText(dialog?.querySelector(".ui-dialog-title")?.textContent || "");
        modals.push(inspectFrame(cw, true, modalTitle));
      } catch (_) {}
    });
    return { capturedAt: new Date().toISOString(), mainPage: mainFrame, openModals: modals };
  }

  function getQuickStatus() {
    const doc = document;
    const modalIframes = Array.from(doc.querySelectorAll(".ui-dialog iframe")).filter(isVisible);
    let activeModalPageId = null;
    if (modalIframes.length > 0) {
      try {
        const lastModal = modalIframes[modalIframes.length - 1];
        activeModalPageId = lastModal.contentWindow?.document?.getElementById("pFlowStepId")?.value || null;
      } catch (_) {}
    }
    const headerBrand =
      cleanText(document.querySelector(".t-Header-logo-link, .t-Header-branding")?.textContent || "") ||
      cleanText(document.title);

    return {
      connected: true,
      title: cleanText(doc.title),
      url: window.location.href,
      appId: doc.getElementById("pFlowId")?.value || null,
      pageId: doc.getElementById("pFlowStepId")?.value || null,
      apexVersion: window.apex?.version || null,
      openModalsCount: modalIframes.length,
      activeModalPageId,
      currentBranchText: headerBrand,
      currentPromId: doc.getElementById("P15020310201_PROM_ID")?.value || null,
      currentPromNumber: doc.getElementById("P15020310201_PROM_NUMBER")?.value || null,
      currentPdeId: doc.getElementById("P15020310201_V_PDE_ID")?.value || null,
      currentJheId:
        doc.getElementById("P12080110203_JHE_ID")?.value ||
        doc.getElementById("P12010110202_JHE_ID")?.value ||
        null,
      currentDocNumber:
        doc.getElementById("P12080110203_DOC_NUMBER")?.value ||
        doc.getElementById("P12010110202_DOC_NUMBER")?.value ||
        null,
    };
  }

  function clickSaveAll() {
    const btn =
      document.getElementById("Btn_Save_All") ||
      Array.from(document.querySelectorAll("button")).find(
        (b) => isVisible(b) && cleanText(b.textContent) === "Lưu"
      );
    if (!btn) {
      throw new Error("Không tìm thấy nút 'Lưu' (Btn_Save_All) trên trang.");
    }
    btn.click();
    return { clicked: true };
  }

  async function selectFirstPdeRow() {
    assertCtkmPage();
    const ctx = getIgContext("Ig_Pde");
    if (!ctx) return { pdeId: document.getElementById("P15020310201_V_PDE_ID")?.value || null };

    // Lấy bản ghi đầu tiên đã lưu (có PDE_ID thật)
    let firstRec = null;
    let modelPdeId = null;
    ctx.model.forEach((rec) => {
      if (!firstRec) {
        const val = ctx.model.getValue(rec, "PDE_ID");
        if (val) {
          firstRec = rec;
          modelPdeId = String(val);
        }
      }
    });

    // Chọn dòng bằng API chính thức của Interactive Grid để kích hoạt Dynamic Action
    if (firstRec && typeof ctx.gridView.setSelectedRecords === "function") {
      try {
        ctx.gridView.setSelectedRecords([firstRec], true);
      } catch (_) {}
    }

    // Click trực tiếp vào 1 ô dữ liệu của dòng đầu để chắc chắn fire sự kiện click/selectionchange
    const firstCell = document.querySelector("#Ig_Pde .a-GV-bdy tr.a-GV-row td.a-GV-cell:nth-child(3)");
    if (firstCell) {
      firstCell.click();
    }
    await sleep(700);

    let pdeId = document.getElementById("P15020310201_V_PDE_ID")?.value || modelPdeId || null;
    if (pdeId && document.getElementById("P15020310201_V_PDE_ID")?.value !== pdeId) {
      writeApexItem("P15020310201_V_PDE_ID", { value: pdeId });
      try {
        window.apex?.region?.("Ig_Pit")?.refresh?.();
      } catch (_) {}
      await sleep(700);
    }

    return { pdeId };
  }

  // ===================== MESSAGE ROUTER =====================

  window.addEventListener("message", async (event) => {
    if (event.source !== window) return;
    const msg = event.data;
    if (!msg || msg.channel !== CHANNEL || msg.direction !== "TO_PAGE") return;

    let responsePayload;
    try {
      switch (msg.action) {
        case "PING_STATUS":
          responsePayload = getQuickStatus();
          break;
        case "INSPECT_PAGE":
          responsePayload = inspectAll();
          break;
        case "CAPTURE_CTKM":
          responsePayload = captureCtkm();
          break;
        case "FILL_CTKM_STEP1":
          responsePayload = fillCtkmStep1(msg.payload);
          break;
        case "FILL_CTKM_PIT":
          responsePayload = fillCtkmPit(msg.payload);
          break;
        case "FILL_CTKM_AI_HEADER":
          responsePayload = fillCtkmAiHeader(msg.payload);
          break;
        case "FILL_CTKM_AI_DETAILS":
          responsePayload = await fillCtkmAiDetails(msg.payload);
          break;
        case "FILL_CTKM_AI_PIT":
          responsePayload = await fillCtkmAiPit(msg.payload);
          break;
        case "CLICK_SAVE_ALL":
          responsePayload = clickSaveAll();
          break;
        case "SELECT_FIRST_PDE":
          responsePayload = await selectFirstPdeRow();
          break;
        case "FILL_CHUNG_TU":
          responsePayload = await fillChungTu(msg.payload);
          break;
        case "UPLOAD_CHUNG_TU_FILES":
          responsePayload = await uploadChungTuFiles(msg.payload);
          break;
        case "NAVIGATE_TO_ROLE_PICKER":
          responsePayload = navigateToRolePicker();
          break;
        case "SELECT_ROLE_GROUP":
          responsePayload = selectRoleGroup(msg.payload);
          break;
        case "OPEN_LAP_PHIEU_HACH_TOAN":
          responsePayload = openLapPhieuHachToan();
          break;
        case "FILL_CHUNG_TU_HEADER_SAVE":
          responsePayload = fillChungTuHeaderAndSave(msg.payload);
          break;
        case "ADD_CHUNG_TU_DST_LINES":
          responsePayload = await addChungTuDstLines(msg.payload);
          break;
        case "OPEN_AND_UPLOAD_CHUNG_TU_FILES":
          responsePayload = await openAndUploadChungTuFiles(msg.payload);
          break;
        case "SCAN_ALL_DST_LIST":
          responsePayload = await scanAllDstList();
          break;
        case "OPEN_CHUNG_TU_TRA":
          responsePayload = openChungTuTra();
          break;
        case "FILL_PAYABLE_HEADER":
          responsePayload = await fillPayableHeader(msg.payload);
          break;
        case "FILL_PAYABLE_LINES":
          responsePayload = await fillPayableLines(msg.payload);
          break;
        default:
          responsePayload = { error: `Unknown action: ${msg.action}` };
      }
    } catch (err) {
      responsePayload = { error: err.message || String(err) };
    }

    window.postMessage(
      {
        channel: CHANNEL,
        direction: "FROM_PAGE",
        requestId: msg.requestId,
        payload: responsePayload,
      },
      "*"
    );
  });
})();
