/* Herbot UI predictive search (kit 1.13, DS-052; from TMH Inventory's INV-428, D555).
   Toby, 29/11/26: "a function that is delivered throughout the UX so that predictive search fill is added to search boxes".

   Link it once, beside the stylesheet:
     <script src="https://herbalmaster.github.io/herbot-ui/hb-predict.js" defer></script>

   Mark a box with data-predict="<id of a JSON script on the page>". The script holds a list of {code, name, note?, rank?}
   (any other fields ride along to the pick). As the user types, the items whose code or name holds every word typed, in
   any order, are listed under the box, best first (code starts with the first word, then lowest rank, then code); the
   matched letters are underlined. Up and Down move, Enter, a click or a tap picks, Escape or Tab closes.

   Options on the box:
     data-predict-fill        picking puts the item's code in the box (a filter box); otherwise the box is cleared
     data-predict-none="..."  the line shown when nothing matches; {q} is replaced by what was typed. No line if absent:
                              the words are the app's, never the kit's
     data-predict-max="8"     how many rows at most (default 8)

   Picking fires "predict:pick" on the box, with the item in event.detail. Nothing is sent anywhere: the list is already on
   the page; if the page rewrites the JSON script, the next keystroke reads the new list.

   For pages that change after loading: HbPredict.attach(box) or HbPredict.attachAll(root); attaching twice does nothing.
   To hide items already chosen: HbPredict.skip(box, ["CODE-1", "CODE-2"]) (a list, a Set or an object keyed by code).
   No libraries; no style here (the look is hbc-predict-* in herbot-ui.css). */
(function (root) {
  "use strict";
  var DEFAULT_MAX = 8, seq = 0;

  function words(q) { return String(q || "").toLowerCase().split(/[\s,]+/).filter(Boolean); }

  function matches(item, ws) {
    var hay = (String(item.code || "") + " " + String(item.name || "")).toLowerCase();
    for (var i = 0; i < ws.length; i++) { if (hay.indexOf(ws[i]) < 0) return false; }
    return true;
  }

  function score(item, ws) {
    var code = String(item.code || "").toLowerCase();
    return [code.indexOf(ws[0]) === 0 ? 0 : 1, Number(item.rank == null ? 9e9 : item.rank), code];
  }

  function cmp(a, b) {
    for (var i = 0; i < a.length; i++) { if (a[i] < b[i]) return -1; if (a[i] > b[i]) return 1; }
    return 0;
  }

  /* The pure part: the rows a query shows. Exported for tools/check.py. */
  function find(items, q, opts) {
    var ws = words(q), skip = (opts && opts.skip) || {}, max = (opts && opts.max) || DEFAULT_MAX;
    if (!ws.length) return [];
    return items.filter(function (it) { return !skip[it.code] && matches(it, ws); })
      .sort(function (a, b) { return cmp(score(a, ws), score(b, ws)); }).slice(0, max);
  }

  /* Which characters of text the typed words cover, as [start, end) runs. */
  function runs(text, ws) {
    var s = String(text || ""), low = s.toLowerCase(), on = new Array(s.length), out = [], start = -1;
    ws.forEach(function (w) {
      var at = low.indexOf(w);
      if (at >= 0) { for (var k = at; k < at + w.length; k++) on[k] = true; }
    });
    for (var i = 0; i <= s.length; i++) {
      if (on[i] && start < 0) start = i;
      if (!on[i] && start >= 0) { out.push([start, i]); start = -1; }
    }
    return out;
  }

  var core = { words: words, matches: matches, find: find, runs: runs };
  if (typeof module !== "undefined" && module.exports) { module.exports = core; }
  if (typeof document === "undefined") return;

  function mark(text, ws) {
    var s = String(text || ""), frag = document.createDocumentFragment(), from = 0;
    runs(s, ws).forEach(function (r) {
      if (r[0] > from) frag.appendChild(document.createTextNode(s.slice(from, r[0])));
      var u = document.createElement("u"); u.textContent = s.slice(r[0], r[1]); frag.appendChild(u);
      from = r[1];
    });
    if (from < s.length) frag.appendChild(document.createTextNode(s.slice(from)));
    return frag;
  }

  function toSkip(v) {
    if (!v) return {};
    var o = {};
    if (Array.isArray(v) || (typeof Set !== "undefined" && v instanceof Set)) { v.forEach(function (c) { o[c] = true; }); return o; }
    return v;
  }

  function attach(input) {
    if (!input || input.hbPredict || !input.getAttribute("data-predict")) return;
    var srcId = input.getAttribute("data-predict"), raw = null, items = [];
    function list() {
      var src = document.getElementById(srcId);
      var text = src ? src.textContent || "[]" : "[]";
      if (text !== raw) { raw = text; try { items = JSON.parse(text); } catch (e) { items = []; } }
      return items;
    }

    var wrap = input.parentElement;
    if (!wrap || !wrap.classList.contains("hbc-predict-wrap")) {
      wrap = document.createElement("span");
      wrap.className = "hbc-predict-wrap";
      input.parentNode.insertBefore(wrap, input);
      wrap.appendChild(input);
    }
    var id = "hbc-predict-" + (++seq);
    var box = document.createElement("div");
    box.className = "hbc-predict-list";
    box.id = id;
    box.setAttribute("role", "listbox");
    if (input.getAttribute("aria-label")) box.setAttribute("aria-label", input.getAttribute("aria-label"));
    box.hidden = true;
    wrap.appendChild(box);
    input.setAttribute("autocomplete", "off");
    input.setAttribute("role", "combobox");
    input.setAttribute("aria-autocomplete", "list");
    input.setAttribute("aria-controls", id);
    input.setAttribute("aria-expanded", "false");
    var shown = [], at = -1, state = { skip: {} };
    input.hbPredict = state;

    function close() {
      box.hidden = true; at = -1;
      input.setAttribute("aria-expanded", "false");
      input.removeAttribute("aria-activedescendant");
    }

    function pick(item) {
      close();
      if (input.hasAttribute("data-predict-fill")) {
        input.value = item.code;
        input.dispatchEvent(new Event("input", { bubbles: true }));
        close();
      } else {
        input.value = "";
      }
      input.dispatchEvent(new CustomEvent("predict:pick", { detail: item, bubbles: true }));
    }

    function fit() {
      box.style.left = "0px";
      var r = box.getBoundingClientRect(), vw = document.documentElement.clientWidth;
      if (r.right > vw - 8) box.style.left = Math.min(0, vw - 8 - r.right) + "px";
    }

    function draw() {
      var q = input.value, ws = words(q);
      box.textContent = "";
      if (!ws.length) { close(); return; }
      shown = find(list(), q, { skip: state.skip, max: Number(input.getAttribute("data-predict-max")) || DEFAULT_MAX });
      if (at >= shown.length) at = shown.length - 1;
      if (!shown.length) {
        var none = input.getAttribute("data-predict-none");
        if (!none) { close(); return; }
        var n = document.createElement("div");
        n.className = "hbc-predict-none";
        n.textContent = none.replace("{q}", q.trim());
        box.appendChild(n);
      }
      shown.forEach(function (it, i) {
        var row = document.createElement("div");
        row.className = "hbc-predict-row";
        row.id = id + "-" + i;
        row.setAttribute("role", "option");
        row.setAttribute("aria-selected", i === at ? "true" : "false");
        var b = document.createElement("span");
        b.className = "hbc-predict-code";
        b.appendChild(mark(it.code, ws));
        row.appendChild(b);
        if (it.name && it.name !== it.code) {
          var nm = document.createElement("span");
          nm.className = "hbc-predict-name";
          nm.appendChild(mark(it.name, ws));
          row.appendChild(nm);
        }
        if (it.note) {
          var note = document.createElement("span");
          note.className = "hbc-predict-note";
          note.textContent = it.note;
          row.appendChild(note);
        }
        row.addEventListener("mousedown", function (e) { e.preventDefault(); });
        row.addEventListener("click", function () { pick(it); });
        row.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") { at = i; mark_at(); } });
        box.appendChild(row);
      });
      box.hidden = false;
      input.setAttribute("aria-expanded", "true");
      mark_at();
      fit();
    }

    function mark_at() {
      for (var i = 0; i < box.children.length; i++) {
        var c = box.children[i];
        if (c.classList.contains("hbc-predict-row")) c.setAttribute("aria-selected", String(c.id === id + "-" + at));
      }
      if (at >= 0) {
        input.setAttribute("aria-activedescendant", id + "-" + at);
        var row = document.getElementById(id + "-" + at);
        if (row && row.scrollIntoView) row.scrollIntoView({ block: "nearest" });
      } else {
        input.removeAttribute("aria-activedescendant");
      }
    }

    input.addEventListener("input", function () { at = -1; draw(); });
    input.addEventListener("focus", function () { if (input.value.trim()) draw(); });
    input.addEventListener("blur", function () { setTimeout(close, 150); });
    input.addEventListener("keydown", function (e) {
      if (box.hidden) {
        if (e.key === "ArrowDown" && input.value.trim()) { draw(); e.preventDefault(); }
        return;
      }
      if (e.key === "ArrowDown") { if (shown.length) { at = Math.min(shown.length - 1, at + 1); mark_at(); } e.preventDefault(); }
      else if (e.key === "ArrowUp") { if (shown.length) { at = Math.max(0, at - 1); mark_at(); } e.preventDefault(); }
      else if (e.key === "Enter") { if (shown.length) { pick(shown[at < 0 ? 0 : at]); e.preventDefault(); } }
      else if (e.key === "Escape") { close(); e.preventDefault(); e.stopPropagation(); }
      else if (e.key === "Tab") { close(); }
    });
  }

  function attachAll(scope) {
    (scope || document).querySelectorAll("input[data-predict]").forEach(attach);
  }

  function skip(input, codes) {
    if (!input) return;
    if (!input.hbPredict) attach(input);
    if (input.hbPredict) input.hbPredict.skip = toSkip(codes);
  }

  root.HbPredict = { attach: attach, attachAll: attachAll, skip: skip, words: words, matches: matches, find: find };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { attachAll(); });
  else attachAll();
})(typeof window !== "undefined" ? window : this);
