# Pagecrown: connect forms to your email and connect your domain

## A. Send contact, newsletter and book entries to your inbox (Resend)
1. Go to resend.com and sign up with the email address where you want to receive everything.
2. In Resend open **API Keys**, then **Create API Key**. Copy it (it starts with `re_`).
3. In Cloudflare: **Workers & Pages**, your Pagecrown project, **Settings**, **Variables and secrets**, **Add**:
   - `RESEND_API_KEY` = the key you copied (choose Secret)
   - `NOTIFY_EMAIL` = your email address (the same one you used for Resend)
4. **Deployments**, then Retry deployment.
5. Open `https://YOUR-SITE/api/forms`. You should see `"email":true`.

Optional later: verify your own domain in Resend, then add `FROM_EMAIL` = `Pagecrown <hello@yourdomain.com>` so emails come from your domain.

Newsletter sign-ups are also saved in the same KV store as the votes (binding `VOTES`). Download the list at `/api/export?type=subscribers&key=YOUR_ADMIN_KEY`.

## B. Connect your domain
1. Cloudflare: **Workers & Pages**, your Pagecrown project, **Custom domains**, **Set up a domain**.
2. Type your domain (for example `pagecrown.com`) and continue.
3. If the domain is registered at Hostinger, Cloudflare shows two **nameservers**. In Hostinger open **Domains**, your domain, **DNS / Nameservers**, **Change nameservers**, and paste the two Cloudflare nameservers.
4. Wait 10 to 60 minutes. Cloudflare turns the domain Active and adds the secure padlock automatically.
