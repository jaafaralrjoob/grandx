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
2. In the Supabase SQL Editor, run [`supabase/schema.sql`](./supabase/schema.sql).
3. Run the migrations in order: [`profile_onboarding_and_avatars`](./supabase/migrations/20261215135735_profile_onboarding_and_avatars.sql), [`phase1_mvp_core`](./supabase/migrations/20261215142629_phase1_mvp_core.sql), [`admin_dashboard_analytics`](./supabase/migrations/20261215144112_admin_dashboard_analytics.sql), [`restrict_trigger_function_execution`](./supabase/migrations/20261215152500_restrict_trigger_function_execution.sql), [`index_foreign_key_columns`](./supabase/migrations/20261215173500_index_foreign_key_columns.sql), then [`restrict_public_team_helper_access`](./supabase/migrations/20261215174200_restrict_public_team_helper_access.sql). They add onboarding and avatar support, core community and tournament features, admin analytics, limit direct execution of trigger-only/helper functions, then index foreign-key columns for common lookups.
4. Copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` using your project URL and publishable/anon key.
5. Configure the Supabase Auth site URL and allow the local and deployed `/onboarding` URLs in the redirect URL list. Email confirmation behavior is controlled in Supabase Auth settings.
6. Restart the Next.js server after setting environment variables.

Hosted Supabase's built-in email service has a low project-wide sending limit and restricts recipients. Configure custom SMTP under **Authentication → SMTP Settings** before opening registration to users; keep email confirmation enabled.

The browser uses only the public publishable/anon key. Row Level Security restricts saved tournaments, registrations, and notification preferences to their owner. Player profiles are opt-in for public display; private profile fields are returned only to the signed-in owner. A database trigger atomically checks tournament status and capacity when a user registers. Never expose a Supabase service-role key in the browser.

The onboarding flow is available at `/onboarding`, the player dashboard at `/dashboard`, and the administration dashboard at `/admin`. Public directories and details are available at `/players`, `/teams`, `/tournaments`, and `/news`. The admin route requires an `admin` or `super_admin` role. After creating the first account, grant an administrator role in the Supabase SQL Editor (replace the email):

```sql
insert into public.user_roles (user_id, role)
select id, 'super_admin'
from auth.users
where email = 'admin@example.com'
on conflict (user_id) do update set role = excluded.role;
```

Dashboard profile and email preferences are stored in Supabase. Email notifications use Resend from a server-side Route Handler. Add `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`, and a verified-domain `EMAIL_FROM` value to the deployment's server environment; keep the service-role and Resend keys out of all `NEXT_PUBLIC_*` variables. Configure custom SMTP separately in Supabase Auth for signup confirmation and password recovery. Users must opt in to email announcements; tournament submission and decision notices are sent only when tournament email updates are enabled. The dashboard includes an email test action and admin announcements to opted-in users.

The registration form collects a unique username, city, account type, optional phone/date of birth, terms acceptance, and optional marketing consent. First-time users complete onboarding with favorite games, skill level, interests, an optional avatar, bio, and social links. The terms and privacy pages are clearly marked as drafts and require owner/legal approval before public launch.

The browser uses only the public publishable/anon key. A database trigger atomically checks tournament status and capacity when a user registers, and records tournament changes in the admin audit log.

## Production checks

```bash
npm run lint
npm run build
```

Before public launch:

- Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in the deployment environment.
- Set `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`, and a verified-domain `EMAIL_FROM` as server-only secrets. Configure custom SMTP separately for Supabase Auth emails.
- Set the production site URL and allowed authentication redirect URLs in Supabase Auth.
- Enable leaked-password protection in Supabase Auth, review the Supabase security/performance advisor findings, and verify row-level security with non-admin accounts.
- Replace and approve the draft terms and privacy policy with the site owner/legal reviewer.
- Test signup, confirmation, sign-in, team requests, tournament registration/review, and email delivery in the production-like environment.
