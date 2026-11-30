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

How the one-vote rule works: a browser that has voted is blocked (stored in the browser and in a server cookie), each email address can vote once (Gmail dots and plus tags count as the same address), throwaway email services are refused, bots are caught by a hidden field and a minimum time on the page, and one network is limited to 10 ballots.
