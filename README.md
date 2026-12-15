# GrandX

GrandX is an Arabic-first, RTL esports community platform for Palestine, built with Next.js App Router.

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Supabase setup

1. Create a Supabase project.
2. In the Supabase SQL Editor, run [`supabase/schema.sql`](./supabase/schema.sql). This creates the tournament, registration, saved-tournament, and team tables, enables Row Level Security, and seeds the tournament directory.
3. Copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` using your project URL and publishable/anon key.
4. Configure the Supabase Auth site URL and redirect URLs for your local and deployed app origins. Email confirmation behavior is controlled in Supabase Auth settings.
5. Restart the Next.js server after setting environment variables.

Hosted Supabase's built-in email service has a low project-wide sending limit and restricts recipients. Configure custom SMTP under **Authentication → SMTP Settings** before opening registration to users; keep email confirmation enabled.

The browser uses only the public publishable/anon key. Row Level Security restricts saved tournaments, registrations, profiles, and notification preferences to their owner. A database trigger atomically checks tournament status and capacity when a user registers. Never expose a Supabase service-role key in the browser.

The player dashboard is available at `/dashboard`; the administration dashboard is at `/admin` and requires an `admin` or `super_admin` role. After creating the first account, grant an administrator role in the Supabase SQL Editor (replace the email):

```sql
insert into public.user_roles (user_id, role)
select id, 'super_admin'
from auth.users
where email = 'admin@example.com'
on conflict (user_id) do update set role = excluded.role;
```

Dashboard profile and email preferences are stored in Supabase. Email notifications use Resend from a server-side Route Handler. Add `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`, and a verified-domain `EMAIL_FROM` value to the deployment's server environment; keep the service-role and Resend keys out of all `NEXT_PUBLIC_*` variables. Configure custom SMTP separately in Supabase Auth for signup confirmation and password recovery. Users must opt in to email announcements; tournament registration confirmations are sent only when tournament email updates are enabled. The dashboard includes an email test action and admin announcements to opted-in users.

The browser uses only the public publishable/anon key. A database trigger atomically checks tournament status and capacity when a user registers, and records tournament changes in the admin audit log.

## Production checks

```bash
npm run lint
npm run build
```
