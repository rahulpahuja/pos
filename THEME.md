# Mobile1x POS theme

Single sources of truth:

- `src/brand.js` — app name, tagline, app icon, feature names + icons (sidebar), icon sizes (`sm 16 / md 20 / lg 24 / xl 32`).
- `src/brand.css` — colour, type scale (`--text-xs…3xl`), semantic text/background/border tokens (`--text-*`, `--bg-*`, `--border-default`), icon-size tokens, Inter font family.
- `src/theme.js` — Astryx theme (navy accent) applied by `<Theme>` in `src/main.jsx`.
- `src/components/Icon.jsx` — the only place the icon set (Phosphor) is chosen. Use `<Icon name="…" size="md" />`.

Rules: no raw hex, px font sizes or ad-hoc icon sizes in views; use the tokens above. Add new features in `FEATURE_SECTIONS`.
