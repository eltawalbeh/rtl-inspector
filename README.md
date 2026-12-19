# RTL Inspector

A privacy-focused browser extension for reviewing right-to-left interfaces. Built for designers and developers working on Arabic, Hebrew and multilingual web products.

## Install locally (Chrome / Chromium)

1. Download or clone this repository and extract it if necessary.
2. Visit `chrome://extensions`.
3. Enable Developer mode, then select **Load unpacked**.
4. Select the folder containing `manifest.json`. Open a regular website and click RTL Inspector.

This is an early development release; it is not distributed through the Chrome Web Store.

## What it checks

| Rule | What to review |
| --- | --- |
| Document metadata | Missing language, invalid direction, RTL language with mismatched direction |
| Language regions | Explicit RTL-language elements with LTR computed direction |
| Free-text inputs | Missing explicit direction on multilingual editable fields |
| Text | RTL-leading text in LTR containers; potentially ambiguous mixed-script punctuation |
| Logical CSS | Inline physical spacing, positioning and alignment declarations in RTL |
| Overflow | Document and elements wider than the viewport |

Scan the active tab, filter findings by severity, jump to an element, or export a JSON report. Findings are suggestions, not automatic fixes or accessibility certification.

## Privacy

Uses only `activeTab` and `scripting`. Scans run on demand in the current page; no server, analytics, remote code or API keys. Reports contain structural selectors, rule metadata, a page origin/path (without query or fragment), and scan counts; no text excerpts or form values. Inspect reports before sharing, because URLs may identify sensitive resources.

## Limitations

- Heuristic and intentionally conservative: mixed-script text and physical CSS can be legitimate.
- Scans the top document only, not embedded frames or shadow trees.
- Inspects inline physical CSS declarations, not all stylesheet rules.
- Scans up to 6,000 elements and returns up to 400 findings, with truncation indicated.
- No automated claim of WCAG compliance; perform manual review.
- Not intended for browser internal pages. Dynamic pages may change after a scan.

## Develop

No build process or dependency installation is required. The scan function in `scanner.js` is self-contained. Load the extension unpacked and use the demo page under `examples/` (enable file URL access in extension settings if opening it from disk, or serve it locally). Expected findings are documented in the demo.

Contributions and reproducible RTL/BiDi examples are welcome. See CONTRIBUTING.md.

## License

MIT. See LICENSE.

[التوثيق باللغة العربية](README.ar.md)

