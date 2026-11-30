# Pagecrown ballot: setup (one time, about 5 minutes)

The ballot page works with Cloudflare Pages Functions (the `functions/` folder). Votes are stored in a Cloudflare KV store.

1. **Create the store.** Cloudflare dashboard, Workers & Pages, KV, Create namespace, name it `pagecrown-votes`.
2. **Connect it.** Workers & Pages, your Pagecrown project, Settings, Bindings (or Functions), Add, KV namespace. Variable name: `VOTES`. Choose `pagecrown-votes`. Do this for Production (and Preview if you test).
3. **Add secrets.** Settings, Variables and Secrets, Add:
   - `ADMIN_KEY`: a long private password only you know. Used to open the results page.
   - `NOTIFY_EMAIL` and `RESEND_API_KEY` (optional): Resend.com free account. You get an email for every vote.
   - `VOTING_OPENS` and `VOTING_CLOSES` (optional, e.g. `2026-12-01T00:00:00Z`): the server then refuses votes outside the window.
4. **Redeploy.** Deployments, Retry deployment (or push any change to GitHub).
5. **Check.** Open `https://pagecrown.pages.dev/api/vote`. You should see `{"ok":true,"configured":true}`.
6. **See results.** Open `/results.html`, enter your admin key. You get the live count per book and a CSV of voter emails.

Each month, edit `ballot-config.js`: new `id` (for example `2027-01`), the voting dates and the nominee slugs for each category. Add `?preview=1` to the ballot URL to test it outside the voting window.

How the one-vote rule works: one ballot per browser (stored in the browser and in a server cookie), one per email address (Gmail dots and plus tags count as the same address), and one per device (same browser type on the same connection, so private windows are caught). One connection can send at most 10 ballots (`NETWORK_LIMIT` in `functions/api/vote.js`). Throwaway email services are refused and simple bots are filtered. Emails are not verified, so a determined person who changes connection and email could still vote again; check the CSV before announcing results. The same device rule can also block two people with identical phones on a shared connection.

Live counts: every visitor sees the same totals, counted from the saved votes.

## Recommended: use a D1 database for instant, exact counts

KV alone works, but a new vote can take a minute or more to appear for other people, and the free plan limits how often totals can be listed (1,000 a day).

1. Cloudflare dashboard, Storage & Databases, D1, Create database, name it `pagecrown-votes`.
2. Your Pagecrown project, Settings, Bindings, Add, D1 database. Variable name: `DB`. Choose `pagecrown-votes`. Save for Production.
3. Redeploy. No tables to create; the site makes them. Votes already in KV are copied over automatically.
4. Open `/api/vote`: it should show `"store":"database"`.

To clear test votes before launch, delete the `vote:`, `device:`, `ip:` keys in the KV namespace. If D1 is connected, also run `DELETE FROM ballots;` in the D1 console (clear KV first).
