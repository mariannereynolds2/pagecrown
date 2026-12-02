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

## Important before public launch
The submission form currently stores data in the visitor's browser `localStorage` only. It does not send submissions to Pagecrown or email confirmations. The ballot is intentionally closed and does not collect votes. Do not treat this as a production voting system.

Before launch, connect a backend/database, admin authentication, file storage for book covers, email delivery, spam protection, and server-side vote verification/rate limits. Add published eligibility, privacy, data-retention, and award rules. Payment must remain separate from editorial selection and award outcomes.
