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

  // Static column editor IDs trên Page 15020310201
  const COL_EDITOR_IDS = {
    MIN_VOLUME_UOM: "C6117259700290652776",
    PROM_VOLUME_UOM: "C6117259700290652780",
    IIT_ID_PROM_BY: "C6117259700290652781",
    IIT_ID: "C6117259700290652829",
    UOM_CODE: "C6117259700290652831",
    OBJECT_ID: "C6117259700290652861",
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
      .replace(/[\u0300-\u036f]/g, "");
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
    return {
      connected: true,
      title: cleanText(doc.title),
      appId: doc.getElementById("pFlowId")?.value || null,
      pageId: doc.getElementById("pFlowStepId")?.value || null,
      apexVersion: window.apex?.version || null,
      openModalsCount: modalIframes.length,
      activeModalPageId,
      currentPromId: doc.getElementById("P15020310201_PROM_ID")?.value || null,
      currentPromNumber: doc.getElementById("P15020310201_PROM_NUMBER")?.value || null,
      currentPdeId: doc.getElementById("P15020310201_V_PDE_ID")?.value || null,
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
