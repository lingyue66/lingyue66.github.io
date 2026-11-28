/* ============================================================
 * Bridge 后台「分类 / 标签快选」
 * 作用：在文章编辑页工具栏加一个「分类快选」按钮，
 *       弹出面板可点选全站已有分类/标签，也能直接输入新的，
 *       保存时只改写这篇文章的 categories / tags。
 * 依赖：scripts/bridge-taxonomy-api.js 提供的两个接口。
 * 注入：/bridge/assets/bridge-taxonomy.js（由 index.html 引入）
 * 说明：不修改插件本体逻辑，插件升级后重新拷贝本文件即可恢复。
 * ============================================================ */

(function () {
  "use strict";

  if (window.__bridgeTaxonomyPickerLoaded) return;
  window.__bridgeTaxonomyPickerLoaded = true;

  var ROOT = (location.pathname.split("/bridge/")[0] || "") + "/";
  var BTN_ID = "bridge-taxonomy-picker-btn";
  var MODAL_ID = "bridge-taxonomy-picker-modal";
  var STYLE_ID = "bridge-taxonomy-picker-style";

  // ---------- 基础工具 ----------

  function isEditPage() {
    return /\/bridge\/post\/edit\//.test(location.pathname);
  }

  function currentPostId() {
    var m = location.pathname.match(/\/bridge\/post\/edit\/([^\/?#]+)/);
    return m ? m[1] : "";
  }

  function apiList() {
    return fetch(ROOT + "api/bridge/taxonomyList", { cache: "no-store" }).then(function (r) {
      return r.json();
    });
  }

  function apiGetPost(id) {
    return fetch(ROOT + "api/posts/getSingle", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8" },
      body: "id=" + encodeURIComponent(id)
    }).then(function (r) {
      return r.json();
    });
  }

  function apiSaveTaxonomy(id, categories, tags) {
    var url =
      ROOT +
      "api/bridge/setTaxonomy?id=" +
      encodeURIComponent(id) +
      "&categories=" +
      encodeURIComponent(categories.map(encodeURIComponent).join("|")) +
      "&tags=" +
      encodeURIComponent(tags.map(encodeURIComponent).join("|"));
    return fetch(url, { cache: "no-store" }).then(function (r) {
      return r.json();
    });
  }

  function unquote(text) {
    var s = String(text || "").trim();
    if (s.length > 1 && /^["']/.test(s) && /["']$/.test(s)) s = s.slice(1, -1);
    return s;
  }

  // 取 front matter 的行：兼容标准写法（开头 --- 结尾 ---）和
  // hexo-front-matter.stringify 保存后丢了开头 --- 的历史文章（只保留结尾 ---）
  function frontMatterLines(raw) {
    var lines = String(raw || "").replace(/^\uFEFF/, "").split(/\r?\n/);
    var isDivider = function (line) {
      return /^---\s*$/.test(String(line == null ? "" : line));
    };
    var start = isDivider(lines[0]) ? 1 : 0;
    for (var i = start; i < lines.length; i++) {
      if (isDivider(lines[i])) return lines.slice(start, i);
    }
    return null;
  }

  // 从 front matter 原文里读出某个列表字段（兼容块列表与 [a, b] 行内写法）
  function readList(raw, key) {
    var lines = frontMatterLines(raw);
    if (!lines) return [];
    var prefix = key + ":";
    for (var i = 0; i < lines.length; i++) {
      var line = lines[i];
      if (line.indexOf(prefix) !== 0) continue;
      var rest = line.slice(prefix.length).trim();
      var result = [];
      if (rest) {
        if (rest.charAt(0) === "[") {
          rest
            .replace(/^\[/, "")
            .replace(/\]$/, "")
            .split(",")
            .forEach(function (item) {
              var v = unquote(item);
              if (v) result.push(v);
            });
        } else {
          var single = unquote(rest);
          if (single) result.push(single);
        }
        return result;
      }
      for (var j = i + 1; j < lines.length; j++) {
        var next = lines[j];
        if (next.trim() === "") break;
        var item = next.match(/^\s*-\s+(.*)$/);
        if (item) {
          var value = unquote(item[1]);
          if (value) result.push(value);
          continue;
        }
        if (/^\s/.test(next)) continue;
        break;
      }
      return result;
    }
    return [];
  }

  // ---------- 样式 ----------

  function injectStyle() {
    if (document.getElementById(STYLE_ID)) return;
    var style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = [
      "#" + BTN_ID + " .bp4-icon{margin-right:4px}",
      ".btx-mask{position:fixed;inset:0;background:rgba(15,23,42,.45);z-index:99999;display:flex;align-items:center;justify-content:center;padding:24px}",
      ".btx-panel{width:min(680px,100%);max-height:86vh;display:flex;flex-direction:column;background:#fff;color:#1f2933;border-radius:10px;box-shadow:0 24px 64px rgba(15,23,42,.32);font-size:13px;line-height:1.6}",
      ".btx-head{display:flex;align-items:center;justify-content:space-between;padding:14px 18px;border-bottom:1px solid #e4e7eb;font-size:15px;font-weight:600}",
      ".btx-close{border:0;background:transparent;font-size:20px;line-height:1;color:#7b8794;cursor:pointer;padding:2px 6px}",
      ".btx-close:hover{color:#1f2933}",
      ".btx-body{padding:14px 18px;overflow:auto}",
      ".btx-sec+.btx-sec{margin-top:16px;padding-top:16px;border-top:1px dashed #e4e7eb}",
      ".btx-title{display:flex;align-items:center;gap:8px;font-weight:600;margin-bottom:8px}",
      ".btx-count{font-weight:400;color:#7b8794;font-size:12px}",
      ".btx-chips{display:flex;flex-wrap:wrap;gap:6px;max-height:150px;overflow:auto;padding:2px}",
      ".btx-chip{border:1px solid #cbd2d9;background:#f5f7fa;color:#3e4c59;border-radius:14px;padding:2px 11px;font-size:12px;cursor:pointer;transition:all .12s}",
      ".btx-chip:hover{border-color:#106ba3;color:#106ba3}",
      ".btx-chip.is-on{background:#106ba3;border-color:#106ba3;color:#fff}",
      ".btx-empty{color:#9aa5b1;font-size:12px}",
      ".btx-inputrow{margin-top:8px}",
      ".btx-inputrow input{width:100%;box-sizing:border-box;border:1px solid #cbd2d9;border-radius:6px;padding:6px 10px;font-size:13px;outline:none}",
      ".btx-inputrow input:focus{border-color:#106ba3;box-shadow:0 0 0 2px rgba(16,107,163,.15)}",
      ".btx-tip{margin-top:14px;color:#7b8794;font-size:12px}",
      ".btx-foot{display:flex;align-items:center;gap:8px;padding:12px 18px;border-top:1px solid #e4e7eb}",
      ".btx-msg{flex:1;color:#c23030;font-size:12px}",
      ".btx-btn{border:1px solid #cbd2d9;background:#fff;color:#3e4c59;border-radius:6px;padding:6px 14px;font-size:13px;cursor:pointer}",
      ".btx-btn:hover{background:#f5f7fa}",
      ".btx-primary{background:#106ba3;border-color:#106ba3;color:#fff}",
      ".btx-primary:hover{background:#0d5888}",
      ".btx-primary:disabled{opacity:.55;cursor:default}"
    ].join("\n");
    document.head.appendChild(style);
  }

  // ---------- 工具栏按钮 ----------

  function removeButton() {
    var btn = document.getElementById(BTN_ID);
    if (btn && btn.parentNode) btn.parentNode.removeChild(btn);
  }

  function findCategoriesButton() {
    var buttons = document.querySelectorAll("button");
    for (var i = 0; i < buttons.length; i++) {
      var text = (buttons[i].textContent || "").replace(/\s+/g, " ").trim();
      if (/^Categories \(\d+\)$/.test(text)) return buttons[i];
    }
    return null;
  }

  function ensureButton() {
    if (!isEditPage()) {
      removeButton();
      return;
    }
    if (document.getElementById(BTN_ID)) return;
    var anchor = findCategoriesButton();
    if (!anchor || !anchor.parentNode) return;

    var btn = anchor.cloneNode(true);
    btn.id = BTN_ID;
    btn.removeAttribute("aria-expanded");
    btn.removeAttribute("aria-controls");
    btn.setAttribute("title", "点选已有分类，或输入新的分类");

    var label = null;
    var spans = btn.querySelectorAll("span");
    for (var i = 0; i < spans.length; i++) {
      if (/Categories \(\d+\)/.test(spans[i].textContent || "")) {
        label = spans[i];
        break;
      }
    }
    if (label) label.textContent = "分类快选";
    else btn.textContent = "分类快选";

    btn.addEventListener("click", function (event) {
      event.preventDefault();
      event.stopPropagation();
      openPicker();
    });

    anchor.parentNode.insertBefore(btn, anchor.nextSibling);
  }

  // ---------- 弹窗 ----------

  function closeModal() {
    var modal = document.getElementById(MODAL_ID);
    if (modal && modal.parentNode) modal.parentNode.removeChild(modal);
    document.removeEventListener("keydown", onEsc);
  }

  function onEsc(event) {
    if (event.key === "Escape") closeModal();
  }

  function openPicker() {
    var id = currentPostId();
    if (!id) return;
    injectStyle();
    closeModal();

    var mask = document.createElement("div");
    mask.className = "btx-mask";
    mask.id = MODAL_ID;
    mask.innerHTML =
      '<div class="btx-panel" role="dialog" aria-label="分类/标签快选">' +
      '<div class="btx-head"><span>分类 / 标签快选</span><button class="btx-close" type="button" aria-label="关闭">&times;</button></div>' +
      '<div class="btx-body"><div class="btx-loading">正在读取文章与已有分类…</div></div>' +
      "</div>";
    document.body.appendChild(mask);
    document.addEventListener("keydown", onEsc);

    mask.addEventListener("click", function (event) {
      if (event.target === mask) closeModal();
    });
    mask.querySelector(".btx-close").addEventListener("click", closeModal);

    Promise.all([apiList(), apiGetPost(id)])
      .then(function (results) {
        var taxonomy = results[0] || {};
        var post = results[1] || {};
        if (post.error) throw new Error(post.error);
        if (!post.raw) throw new Error("没读到文章内容，请刷新页面后重试");
        renderPanel(mask, id, post.raw, {
          categories: taxonomy.categories || [],
          tags: taxonomy.tags || []
        });
      })
      .catch(function (error) {
        var body = mask.querySelector(".btx-body");
        if (body) body.innerHTML = '<div class="btx-msg">加载失败：' + escapeHtml(String(error.message || error)) + "</div>";
      });
  }

  function escapeHtml(text) {
    return String(text).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function renderPanel(mask, id, raw, all) {
    var selected = {
      categories: readList(raw, "categories"),
      tags: readList(raw, "tags")
    };

    var panel = mask.querySelector(".btx-panel");
    panel.innerHTML =
      '<div class="btx-head"><span>分类 / 标签快选</span><button class="btx-close" type="button" aria-label="关闭">&times;</button></div>' +
      '<div class="btx-body">' +
      '<div class="btx-sec" data-key="categories"></div>' +
      '<div class="btx-sec" data-key="tags"></div>' +
      '<div class="btx-tip">灰色是全站已有的分类/标签，点一下选中，再点取消；列表里没有的直接在下面输入后回车。保存只改这篇文章，不动正文。</div>' +
      "</div>" +
      '<div class="btx-foot"><span class="btx-msg"></span><button class="btx-btn btx-cancel" type="button">取消</button><button class="btx-btn btx-primary" type="button">保存分类</button></div>';

    panel.querySelector(".btx-close").addEventListener("click", closeModal);
    panel.querySelector(".btx-cancel").addEventListener("click", closeModal);

    var sections = {
      categories: panel.querySelector('.btx-sec[data-key="categories"]'),
      tags: panel.querySelector('.btx-sec[data-key="tags"]')
    };

    function drawSection(key, label) {
      var box = sections[key];
      box.innerHTML =
        '<div class="btx-title">' +
        label +
        ' <span class="btx-count">已选 ' +
        selected[key].length +
        "</span></div>" +
        '<div class="btx-chips"></div>' +
        '<div class="btx-inputrow"><input type="text" placeholder="输入新' +
        label +
        '，回车添加"></div>';

      var chips = box.querySelector(".btx-chips");
      var names = all[key].slice();
      selected[key].forEach(function (name) {
        if (names.indexOf(name) === -1) names.push(name);
      });

      if (names.length === 0) {
        var empty = document.createElement("span");
        empty.className = "btx-empty";
        empty.textContent = "暂无已有" + label + "，直接输入新的即可";
        chips.appendChild(empty);
      }

      names.forEach(function (name) {
        var chip = document.createElement("button");
        chip.type = "button";
        chip.className = "btx-chip" + (selected[key].indexOf(name) >= 0 ? " is-on" : "");
        chip.textContent = name;
        chip.addEventListener("click", function () {
          var pos = selected[key].indexOf(name);
          if (pos >= 0) selected[key].splice(pos, 1);
          else selected[key].push(name);
          drawSection(key, label);
        });
        chips.appendChild(chip);
      });

      var input = box.querySelector("input");
      input.addEventListener("keydown", function (event) {
        if (event.key !== "Enter") return;
        event.preventDefault();
        var value = input.value.trim();
        if (!value) return;
        if (selected[key].indexOf(value) === -1) selected[key].push(value);
        input.value = "";
        drawSection(key, label);
        var again = sections[key].querySelector("input");
        if (again) again.focus();
      });
    }

    drawSection("categories", "分类");
    drawSection("tags", "标签");

    var msg = panel.querySelector(".btx-msg");
    var saveBtn = panel.querySelector(".btx-primary");

    saveBtn.addEventListener("click", function () {
      var dirtySave = null;
      var buttons = document.querySelectorAll("button");
      for (var i = 0; i < buttons.length; i++) {
        var text = (buttons[i].textContent || "").replace(/\s+/g, " ").trim();
        if (text === "保存" || text === "Save") {
          dirtySave = buttons[i];
          break;
        }
      }
      if (dirtySave && dirtySave.disabled === false) {
        msg.textContent = "正文还有未保存的修改，请先点右上角「保存」，再回来改分类。";
        return;
      }

      msg.textContent = "";
      saveBtn.disabled = true;
      saveBtn.textContent = "保存中…";
      apiSaveTaxonomy(id, selected.categories, selected.tags)
        .then(function (result) {
          if (!result || !result.ok) throw new Error((result && result.error) || "保存失败");
          saveBtn.textContent = "已保存，正在刷新…";
          setTimeout(function () {
            location.reload();
          }, 600);
        })
        .catch(function (error) {
          saveBtn.disabled = false;
          saveBtn.textContent = "保存分类";
          msg.textContent = "保存失败：" + String(error.message || error);
        });
    });
  }

  // ---------- 挂载与跟随路由 ----------

  var timer = null;
  function scheduleEnsure() {
    if (timer) return;
    timer = setTimeout(function () {
      timer = null;
      try {
        ensureButton();
      } catch (e) {
        /* 忽略，下次 DOM 变化再试 */
      }
    }, 250);
  }

  function start() {
    injectStyle();
    ensureButton();
    var observer = new MutationObserver(scheduleEnsure);
    observer.observe(document.body, { childList: true, subtree: true });
    window.addEventListener("popstate", scheduleEnsure);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();