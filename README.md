# Pagecrown — first website foundation

A responsive static-site starter for Pagecrown, including:
- Homepage and responsive mobile navigation
- How It Works page with the monthly award process and fairness principles
- Author submission form (browser-only demo storage)
- Live monthly ballot with a seven-day voting window and live vote counts
- Original editorial hero image in `assets/hero-reader.jpg`

## Preview locally
Open `index.html` in a browser, or run a local static server from this folder:

```bash
python -m http.server 8000
```

Then visit http://localhost:8000.

## Operational notes
The book submission and contact forms send entries to the configured server endpoint. The monthly ballot uses the Cloudflare Pages Function in `functions/` and requires its vote store and environment bindings to be configured. Check the API health endpoint and the current `ballot-config.js` dates before each voting cycle. Do not assume a ballot is open solely because its page is visible.

Keep admin credentials private. Review the published eligibility, privacy, data-retention, and award rules regularly. Payment must remain separate from editorial selection, reader voting, and award outcomes.
