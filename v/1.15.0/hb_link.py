"""Herbot UI record and file links for apps that build HTML in Python (kit 1.14, DS-054; rule 23, D627).

The twin of hb-link.js: the same addresses, the same refusals. Copy this file into the app at a kit tag
(or fetch it from https://herbalmaster.github.io/herbot-ui/hb_link.py), never rewrite it.

    from hb_link import record_url, file_url, link
    link("P01011, FSDLS to assemble at MWH", record_url("purchase.order", 1011))
    link("[INV-111] Card title", record_url("project.task", 2936, project=24))
    link("docs/ui-rules.md", file_url("herbalmaster/tmh-design-system:docs/ui-rules.md"))

link() returns an <a> that opens in a new tab, or <span class="hbc-nolink" title="no link yet"> when
there is no safe address, so a missing address is visible, never a dead link.
"""
import html
import re
from urllib.parse import quote

ODOO = "https://herbnet.themasterherbalist.co.uk"
# Models whose Odoo address is not /odoo/<model>/<id>. Every other model uses that form.
_PATHS = {
    "project.task": lambda i, project: f"/odoo/project/{project}/tasks/{i}" if project else None,
    "project.project": lambda i, project: f"/odoo/project/{i}",
    "knowledge.article": lambda i, project: f"/knowledge/article/{i}",
}
_SECRET = re.compile(r"([?&#;]|^)(api[_-]?key|key|token|access[_-]?token|auth|secret|password|passwd|pwd|sig|signature|code)=",
                     re.I)
_MODEL = re.compile(r"^[a-z][a-z0-9_]*(\.[a-z0-9_]+)+$")
_GITHUB = re.compile(r"^([A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+)(@([A-Za-z0-9_./-]+))?:([^\s?#]+)$")
_DRIVE = re.compile(r"^drive:([A-Za-z0-9_-]{10,})$")


def safe(url) -> bool:
    """False for anything but https, and for any address carrying a key, token, secret, password or signature."""
    return (isinstance(url, str) and url.startswith("https://") and not _SECRET.search(url)
            and not re.search(r"//[^/]*@", url))


def record_url(model, record_id, project=None):
    """The Odoo address of one record, or None."""
    rid, model = str("" if record_id is None else record_id).strip(), str(model or "").strip()
    if not rid.isdigit() or not _MODEL.match(model):
        return None
    path = _PATHS[model](rid, project) if model in _PATHS else f"/odoo/{model}/{rid}"
    return ODOO + path if path else None


def file_url(ref):
    """A GitHub page ("owner/repo[@branch]:path") or a Drive file ("drive:<id>"), or None."""
    ref = str(ref or "").strip()
    m = _DRIVE.match(ref)
    if m:
        return f"https://drive.google.com/file/d/{m.group(1)}/view"
    m = _GITHUB.match(ref)
    if m and ".." not in m.group(4):
        path = "/".join(quote(p, safe="") for p in m.group(4).lstrip("/").split("/"))
        return f"https://github.com/{m.group(1)}/blob/{m.group(3) or 'main'}/{path}"
    return ref if ref.startswith("https://") and safe(ref) else None


def link(text, url, cls="hbc-link"):
    """The name as the link, in a new tab; a visible "no link yet" when there is no safe address."""
    t = html.escape(str(text))
    if url and safe(url):
        return (f'<a class="{html.escape(cls)}" href="{html.escape(url)}" target="_blank" '
                f'rel="noopener noreferrer">{t}</a>')
    return f'<span class="hbc-nolink" title="no link yet">{t}</span>'
