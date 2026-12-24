/* Herbot UI record and file links (kit 1.14, DS-054; rule 23, D627; Herbot Audit LINK-01).
   Toby, 10/12/26: "whenever an app refers to an odoo record, it links to that record. Smae for all files."

   Link it once, beside the stylesheet:
     <script src="https://herbalmaster.github.io/herbot-ui/hb-link.js" defer></script>

   In the page, mark the name and the script makes it the link (new tab, rel="noopener noreferrer", class hbc-link):
     <a data-hb-record="purchase.order:1011">P01011, FSDLS to assemble at MWH</a>
     <a data-hb-record="project.task:2936" data-hb-project="24">[INV-111] Card title</a>
     <a data-hb-file="herbalmaster/tmh-design-system:docs/ui-rules.md">docs/ui-rules.md</a>
     <a data-hb-file="drive:1AbC...">The Drive file</a>
   With no address (no id, an unknown form, or a key or token in it) the element becomes
   <span class="hbc-nolink">, with "no link yet" as its title, so a missing address is visible, never a dead link.

   In code: HbLink.record(model, id, {project}) and HbLink.file(ref) return the address or null;
   HbLink.safe(url) is false for any address carrying a key, token, secret, password or signature;
   HbLink.apply(root) marks what was added after loading (it runs once by itself on load).
   The same functions in Python: hb_link.py. Nothing is sent anywhere. */
(function (root) {
  "use strict";
  var ODOO = "https://herbnet.themasterherbalist.co.uk";
  // Models whose Odoo address is not /odoo/<model>/<id>. Every other model uses that form.
  var PATHS = {
    "project.task": function (id, o) { return o && o.project ? "/odoo/project/" + o.project + "/tasks/" + id : null; },
    "project.project": function (id) { return "/odoo/project/" + id; },
    "knowledge.article": function (id) { return "/knowledge/article/" + id; }
  };
  var SECRET = /([?&#;]|^)(api[_-]?key|key|token|access[_-]?token|auth|secret|password|passwd|pwd|sig|signature|code)=/i;

  function safe(url) {
    return typeof url === "string" && /^https:\/\//.test(url) && !SECRET.test(url) && !/\/\/[^\/]*@/.test(url);
  }

  function record(model, id, opts) {
    id = String(id == null ? "" : id).trim();
    model = String(model || "").trim();
    if (!/^\d+$/.test(id) || !/^[a-z][a-z0-9_]*(\.[a-z0-9_]+)+$/.test(model)) return null;
    var p = PATHS[model] ? PATHS[model](id, opts || {}) : "/odoo/" + model + "/" + id;
    return p ? ODOO + p : null;
  }

  function file(ref) {
    ref = String(ref || "").trim();
    var m = /^drive:([A-Za-z0-9_-]{10,})$/.exec(ref);
    if (m) return "https://drive.google.com/file/d/" + m[1] + "/view";
    m = /^([A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+)(@([A-Za-z0-9_.\/-]+))?:([^\s?#]+)$/.exec(ref);
    if (m && m[4].indexOf("..") < 0) {
      var path = m[4].replace(/^\/+/, "").split("/").map(encodeURIComponent).join("/");
      return "https://github.com/" + m[1] + "/blob/" + (m[3] || "main") + "/" + path;
    }
    return /^https:\/\//.test(ref) && safe(ref) ? ref : null;
  }

  function mark(el) {
    if (el.getAttribute("data-hb-linked")) return;
    el.setAttribute("data-hb-linked", "1");
    var rec = el.getAttribute("data-hb-record"), url;
    if (rec !== null) {
      var i = rec.lastIndexOf(":");
      url = record(rec.slice(0, i), rec.slice(i + 1), { project: el.getAttribute("data-hb-project") });
    } else {
      url = file(el.getAttribute("data-hb-file"));
    }
    if (url && safe(url) && el.tagName === "A") {
      el.href = url;
      el.target = "_blank";
      el.rel = "noopener noreferrer";
      if (!/\bhb-sku\b|\bhb-btn-ext\b/.test(el.className)) el.classList.add("hbc-link");
      return;
    }
    var span = el.ownerDocument.createElement("span");
    span.className = "hbc-nolink";
    span.title = "no link yet";
    span.textContent = el.textContent;
    el.replaceWith(span);
  }

  function apply(scope) {
    var els = (scope || document).querySelectorAll("[data-hb-record],[data-hb-file]");
    for (var i = 0; i < els.length; i++) mark(els[i]);
  }

  var api = { record: record, file: file, safe: safe, apply: apply, ODOO: ODOO };
  if (typeof module === "object" && module.exports) module.exports = api;
  root.HbLink = api;
  if (typeof document !== "undefined") {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { apply(); });
    else apply();
  }
})(typeof window !== "undefined" ? window : globalThis);
