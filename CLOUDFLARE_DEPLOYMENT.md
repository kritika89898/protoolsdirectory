# Cloudflare self-deployment

This project has a standalone Cloudflare Worker deployment path. It preserves the public directory, D1-backed catalog, submissions, guides, prompts, and administrator review queue.

The Cloudflare configuration already binds `DB` to database `b21bd811-b78b-409c-ae52-48de358d72a7`. The committed configuration contains no Cloudflare Access team domain, audience, token, or account credential.

## 1. Install and sign in

From this `site` directory in PowerShell:

```powershell
npm install
npx wrangler login
```

Confirm that the supplied database belongs to the selected Cloudflare account:

```powershell
npx wrangler d1 list
```

The list must contain database ID `b21bd811-b78b-409c-ae52-48de358d72a7` before continuing.

## 2. Build, migrate, and make the first deployment

```powershell
npm run build:cloudflare
npm run db:migrate:cloudflare
npx wrangler deploy
```

The migration creates and seeds the catalog tables. The first deployment provides the `workers.dev` hostname needed for the Access application. Public pages work immediately; the administrator paths intentionally return `401` until Access is configured.

Verify the seed count:

```powershell
npx wrangler d1 execute DB --remote --command "SELECT COUNT(*) AS resource_count FROM resources"
```

The expected result is `100`.

## 3. Create the Cloudflare Access application

In the Cloudflare dashboard:

1. Open **Zero Trust → Access controls → Applications**.
2. Create a **Self-hosted** application named `ProToolsDirectory Admin`.
3. Add both protected paths using the deployed hostname:
   - `your-hostname/admin*`
   - `your-hostname/api/admin/*`
4. Create an **Allow** policy whose email selector contains only `kritikabhanariya101@gmail.com`.
5. Enable an identity provider. Cloudflare One-time PIN is suitable for a single-email administrator if no other identity provider is connected.
6. Save the application, then copy its **Application Audience (AUD) tag**.
7. Copy the team domain shown in Zero Trust settings, such as `your-team.cloudflareaccess.com`.

If a custom domain is added later, add the same two protected paths for that hostname before using its administrator page.

## 4. Store the Access settings

Run each command and paste the requested value when Wrangler prompts. Values entered this way are not committed to the repository.

```powershell
npx wrangler secret put CF_ACCESS_TEAM_DOMAIN
npx wrangler secret put CF_ACCESS_AUD
```

Use the team domain without `https://`. Deploy again after both values are present:

```powershell
npm run deploy:cloudflare
```

## 5. Verify production

Check these routes:

- `/` loads without signing in.
- `/api/resources` returns the catalog.
- `/submit.html` stores a pending submission.
- `/admin` redirects through Cloudflare Access and only permits the administrator email.
- `/admin.html` is protected identically.
- `/api/admin/submissions` rejects requests without a valid Access identity.

After signing in, reject any test submission from the administrator queue.

## Authentication design

The standalone Worker uses `AUTH_PROVIDER=cloudflare_access`. It accepts identity only after verifying Cloudflare's RS256 JWT signature, issuer, audience, time claims, and email. It then applies the separate `ADMIN_EMAILS` or `ADMIN_USER_IDS` allowlist. OpenAI Sites headers are ignored in this mode, and cross-origin administrator mutations are rejected.

The existing OpenAI Sites deployment path remains available and continues to use its own platform authentication when `AUTH_PROVIDER` is absent or set to `openai_sites`.

## Custom domain

Once the Worker works on `workers.dev`, add a domain under **Workers & Pages → protoolsdirectory → Settings → Domains & Routes**. Create the matching Access paths before opening `/admin` on the new hostname. Keep the `workers.dev` administrator paths protected as well, or disable that hostname after the custom domain is working.

## Later updates

For ordinary application updates:

```powershell
npm run build:cloudflare
npx wrangler deploy
```

When a new file appears in `drizzle/`, apply migrations before deployment or use:

```powershell
npm run deploy:cloudflare
```
