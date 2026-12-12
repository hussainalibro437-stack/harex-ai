# HAREX AI — Milestone 1

A fresh, isolated React + TypeScript + Vite workspace with Supabase email/password sign-in, owner-only dashboard reads, private storage buckets, and the first database foundation migration.

## Isolation rule — do not skip

- Create a **new Supabase project** for HAREX AI. Do not reuse the HAREX Store project URL, anon key, service-role key, database, or storage.
- Create a **new GitHub repository** and a **new Netlify site** for HAREX AI.
- Do not change the existing HAREX Store repository, environment variables, Supabase project, or Netlify site.
- Use a distinct project name, for example `harex-ai-prod`; optional domain later: `ai.harexpakk.netlify.app`.

## 1. Local setup

Requirements: Node.js 20.19+ or 22.12+, npm, and a Supabase account.

```bash
npm install
cp .env.example .env
npm run dev
```

Open the local URL printed by Vite. Fill `.env` with the URL and publishable/anon key from the **new HAREX AI Supabase project**. The browser key is expected to be public; never put a service-role key in a `VITE_` variable.

## 2. Supabase setup

1. Create a new Supabase project and save its database password securely.
2. In Authentication → Providers, enable Email. For the initial owner account, create/invite your email from Authentication → Users (or temporarily enable email signups, create the account, then disable public signups).
3. Open SQL Editor in the **new HAREX AI project**.
4. Run `supabase/migrations/20261211000100_harex_ai_foundation.sql` once.
5. If the user was created before the migration, the profile trigger did not run for that user. Run the bootstrap SQL below, replacing the email with the exact owner email:

```sql
insert into public.profiles (id, email, role)
select id, email, 'owner'::public.app_role
from auth.users
where lower(email) = lower('YOUR_OWNER_EMAIL@example.com')
on conflict (id) do update set email = excluded.email;
```

6. If the user is created after the migration, their profile defaults to `member`. Promote the intended owner using the same SQL above. Do not add a public client-side role editor.
7. In Authentication → URL Configuration, set the Site URL to your HAREX AI Netlify URL and add local/dev and production redirect URLs as appropriate.

The dashboard deliberately refuses to treat a newly signed-up user as owner. Only the SQL-side promotion grants owner dashboard reads. Token ciphertext is kept in `connected_account_secrets`, which has no client grants; OAuth state is also server-only.

## 3. Environment variables

Copy `.env.example` to `.env` and set:

```env
VITE_SUPABASE_URL=https://YOUR-NEW-PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_NEW_PROJECT_PUBLISHABLE_OR_ANON_KEY
```

Use the publishable key if your Supabase project shows the newer key format, otherwise the legacy anon key. Never use `service_role` / secret key in frontend code.

## 4. Deploy to Netlify

1. Push this folder to a **new GitHub repository** named `harex-ai`.
2. In Netlify, choose Add new site → Import an existing project and select that new repository.
3. Build command: `npm run build`; publish directory: `dist`. `netlify.toml` already contains these values.
4. In Netlify → Site configuration → Environment variables, add the two `VITE_SUPABASE_*` values from the new HAREX AI Supabase project.
5. Deploy. Set the resulting Netlify URL as the Supabase Auth Site URL and add it to allowed redirect URLs.
6. Test sign-in and sign-out. Confirm that a `member` account does not see owner workspace data; confirm your promoted `owner` account sees the dashboard.

## 5. What's included and what is not

Included: secure login shell, responsive dark dashboard, profile bootstrap, owner role stored server-side, RLS-protected read access, initial agent/task/account/approval/content tables, private storage buckets, token-secret separation, Netlify SPA routing.

Not yet included: AI chat/model calls, agent orchestration, OAuth provider connections, background workers/queues, file upload UI, media rendering, social publishing, approvals UI, or account management. Those are subsequent milestones. Sidebar items marked as upcoming are placeholders, not working integrations.

## Security notes

- Do not commit `.env` or share Supabase secret/service-role keys.
- Do not store provider tokens in `connected_accounts` or browser storage.
- Keep all privileged writes in server-side Edge Functions in later milestones.
- Do not make the storage buckets public. Add per-user storage policies only alongside authenticated upload endpoints.
- Restrict who can create accounts after the owner account is established.
