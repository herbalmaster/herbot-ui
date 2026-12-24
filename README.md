# Herbot UI

DM Sans for text, Poppins for headings (D262).

The typography stylesheet for TMH's internal tools: font, type scale, line heights and a font-size
control. Published here so the apps can load it over a CDN; **the source of truth is the private
repo `herbalmaster/tmh-design-system` (`app-kit/`), and this repo is a copy at the same tag.**

Nothing brand-related is here: no logos, no brand colours, no product information.

## Use it

```html
<link rel="stylesheet" href="https://herbalmaster.github.io/herbot-ui/herbot-ui.css">
```

The fixed address above is overwritten at each release (10-minute cache), and every version is kept at `https://herbalmaster.github.io/herbot-ui/v/<version>/herbot-ui.css`. The jsDelivr address (`@1`, `@v1.1.1`) still works but a browser may keep `@1` for 7 days. For a self-contained page that must work offline, inline the file's
contents at a tag instead, with `/* herbot-ui.css @ vX.Y.Z */` as the first line.

Then paste `app-kit/font-size-control.html` just inside `<body>`, unchanged.

`app-kit/example.html` shows the kit in use.

## Every record and file is a link (rule 23)

On every app screen, a named Odoo record or file is the link to it, opening in a new tab, never a bare number or path.
No link carries a key or token; a record or file with no address yet says so. The kit does it for you:

```html
<script src="https://herbalmaster.github.io/herbot-ui/hb-link.js" defer></script>
<a data-hb-record="purchase.order:1011">P01011, FSDLS to assemble at MWH</a>
<a data-hb-file="herbalmaster/tmh-design-system:docs/ui-rules.md">docs/ui-rules.md</a>
```

Apps that build HTML in Python use `app-kit/hb_link.py`. `app-kit/ui-kit.html#part-link` shows it.

## Installable apps

`app-kit/icons/<app>/` holds each internal app's icon set and manifest, with `app-kit/sw.js` and
`app-kit/head-snippet.html`. **Serve those from your own origin, not from this CDN**: a manifest,
its icons and a service worker must be same-origin.

## Notes

- The control only scales **rem-based** sizes. Any `px` font-size in your app will not move.
- The chosen size is stored per origin, so each app remembers its own.
- Poppins loads from the stylesheet itself (Fontsource, OFL); no Google Fonts link is needed.

## Versions

Tags here match `tmh-design-system`. A change is made and released there, then copied here at the
same tag. Files are MIT-licensed; Poppins is OFL.
