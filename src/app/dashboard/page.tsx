"use client";

import {
  ArrowUpLeft,
  Bell,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  CircleUserRound,
  Gamepad2,
  Heart,
  LoaderCircle,
  LogOut,
  Mail,
  Shield,
  Sparkles,
  Trophy,
  UsersRound,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import type { User } from "@supabase/supabase-js";
import { useRouter } from "next/navigation";
import type { Database } from "@/lib/database.types";
import { getSupabaseBrowserClient } from "@/lib/supabase";

type Profile = Database["public"]["Tables"]["profiles"]["Row"];
type Preferences = Database["public"]["Tables"]["notification_preferences"]["Row"];
type Tournament = Database["public"]["Tables"]["tournaments"]["Row"];
type Registration = Database["public"]["Tables"]["tournament_registrations"]["Row"];
type Team = Pick<Database["public"]["Tables"]["teams"]["Row"], "id" | "name" | "game" | "points">;
type TeamInvitation = Database["public"]["Tables"]["team_invitations"]["Row"];
type IncomingInvitation = { invitation: TeamInvitation; team: Team | null };
type Notification = Database["public"]["Tables"]["notifications"]["Row"];

const gameOptions = ["Valorant", "PUBG MOBILE", "Counter-Strike 2", "League of Legends", "EA SPORTS FC 25", "Call of Duty", "Mobile Legends", "Free Fire", "Dota 2", "Minecraft", "Rocket League"];
const defaultPreferences: Omit<Preferences, "user_id" | "updated_at"> = {
  email_enabled: false,
  tournament_updates: true,
  team_updates: true,
  announcements: false,
};

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "تعذر إكمال العملية. حاول مرة أخرى.";
}

function emailEnabledLabel(preferences: Preferences | null): string {
  return preferences?.email_enabled ? "البريد مفعّل" : "البريد متوقف";
}

export default function PlayerDashboard() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [preferences, setPreferences] = useState<Preferences | null>(null);
  const [emailOptIn, setEmailOptIn] = useState(false);
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [invitations, setInvitations] = useState<IncomingInvitation[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [respondingInvitation, setRespondingInvitation] = useState<number | null>(null);
  const [savedCount, setSavedCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [currentTime, setCurrentTime] = useState<number | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPreferences, setSavingPreferences] = useState(false);
  const [sendingTest, setSendingTest] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      try {
        const supabase = getSupabaseBrowserClient();
        const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
        if (sessionError) throw sessionError;
        const currentUser = sessionData.session?.user ?? null;
        if (!active) return;
        setUser(currentUser);
        if (!currentUser) return;

        const [
          profileResult,
          preferenceResult,
          tournamentResult,
          registrationResult,
          membershipResult,
          invitationResult,
          notificationResult,
          savedResult,
        ] = await Promise.all([
          supabase.rpc("get_my_profile").maybeSingle(),
          supabase.from("notification_preferences").select("*").eq("user_id", currentUser.id).maybeSingle(),
          supabase.from("tournaments").select("*").order("starts_at", { ascending: true }),
          supabase.from("tournament_registrations").select("*").eq("user_id", currentUser.id).order("created_at", { ascending: false }),
          supabase.from("team_members").select("team_id").eq("user_id", currentUser.id).eq("status", "active"),
          supabase.from("team_invitations").select("*").eq("invited_user_id", currentUser.id).eq("status", "pending").order("created_at", { ascending: false }),
          supabase.from("notifications").select("*").eq("user_id", currentUser.id).order("created_at", { ascending: false }).limit(10),
          supabase.from("saved_tournaments").select("tournament_id").eq("user_id", currentUser.id),
        ]);
        if (profileResult.error) throw profileResult.error;
        if (preferenceResult.error) throw preferenceResult.error;
        if (tournamentResult.error) throw tournamentResult.error;
        if (registrationResult.error) throw registrationResult.error;
        if (membershipResult.error) throw membershipResult.error;
        if (invitationResult.error) throw invitationResult.error;
        if (notificationResult.error) throw notificationResult.error;
        if (savedResult.error) throw savedResult.error;
        const memberTeamIds = membershipResult.data.map((membership) => membership.team_id);
        const relatedTeamIds = [...new Set([...memberTeamIds, ...invitationResult.data.map((invitation) => invitation.team_id)])];
        let relatedTeams: Team[] = [];
        if (relatedTeamIds.length) {
          const teamResult = await supabase.from("teams").select("id,name,game,points").in("id", relatedTeamIds);
          if (teamResult.error) throw teamResult.error;
          relatedTeams = teamResult.data;
        }
        if (!active) return;

        setProfile(profileResult.data);
        setPreferences(preferenceResult.data);
        setEmailOptIn(preferenceResult.data?.email_enabled ?? false);
        setTournaments(tournamentResult.data);
        setRegistrations(registrationResult.data);
        const teamById = new Map(relatedTeams.map((team) => [team.id, team]));
        setTeams(memberTeamIds.map((teamId) => teamById.get(teamId)).filter((team): team is Team => Boolean(team)));
        setInvitations(invitationResult.data.map((invitation) => ({ invitation, team: teamById.get(invitation.team_id) ?? null })));
        setNotifications(notificationResult.data);
        setSavedCount(savedResult.data.length);
        setCurrentTime(Date.now());
      } catch (loadError) {
        if (active) setError(getErrorMessage(loadError));
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadDashboard();
    return () => {
      active = false;
    };
  }, []);

  const displayName = profile?.display_name || String(user?.user_metadata.display_name ?? "") || user?.email?.split("@")[0] || "لاعب جراند إكس";
  const favoriteGames = profile?.favorite_games ?? [];
  const profileCompletion = useMemo(() => {
    if (!profile) return 0;
    const socialLinks = profile.social_links;
    const hasSocialLinks = Boolean(
      socialLinks
      && typeof socialLinks === "object"
      && !Array.isArray(socialLinks)
      && Object.values(socialLinks).some((value) => typeof value === "string" && value.trim()),
    );
    return (
      (profile.avatar_url ? 15 : 0)
      + (profile.favorite_games.length ? 20 : 0)
      + (profile.skill_level ? 15 : 0)
      + (profile.interests.length ? 15 : 0)
      + (profile.bio.trim() ? 15 : 0)
      + (hasSocialLinks ? 10 : 0)
      + (profile.city.trim() && profile.account_type ? 10 : 0)
    );
  }, [profile]);
  const upcomingTournaments = useMemo(
    () => currentTime === null ? [] : tournaments.filter((tournament) => new Date(tournament.starts_at).getTime() >= currentTime).slice(0, 3),
    [currentTime, tournaments],
  );
  const tournamentNames = useMemo(
    () => new Map(tournaments.map((tournament) => [tournament.id, tournament.name])),
    [tournaments],
  );
  const registrationIds = useMemo(
    () => new Set(registrations.map((registration) => registration.tournament_id)),
    [registrations],
  );

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user) return;
    setSavingProfile(true);
    setError("");
    setMessage("");
    const formData = new FormData(event.currentTarget);
    const username = String(formData.get("username") ?? "").trim().replace(/^@/, "");
    if (!/^[A-Za-z0-9_]{3,30}$/.test(username)) {
      setError("اسم المستخدم يجب أن يتكون من 3 إلى 30 حرفًا أو رقمًا أو شرطة سفلية.");
      setSavingProfile(false);
      return;
    }
    const nextProfile = {
      id: user.id,
      display_name: String(formData.get("display_name") ?? "").trim(),
      username,
      city: String(formData.get("city") ?? "").trim(),
      favorite_games: formData.getAll("favorite_games").map(String),
      updated_at: new Date().toISOString(),
    };
    try {
      const { data, error: saveError } = await getSupabaseBrowserClient()
        .from("profiles")
        .upsert(nextProfile)
        .select("*")
        .single();
      if (saveError) throw saveError;
      setProfile(data);
      setMessage("تم حفظ ملفك الشخصي.");
    } catch (saveError) {
      setError(getErrorMessage(saveError));
    } finally {
      setSavingProfile(false);
    }
  }

  async function savePreferences(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user) return;
    setSavingPreferences(true);
    setError("");
    setMessage("");
    const formData = new FormData(event.currentTarget);
    const nextPreferences = {
      user_id: user.id,
      email_enabled: formData.has("email_enabled"),
      tournament_updates: formData.has("tournament_updates"),
      team_updates: formData.has("team_updates"),
      announcements: formData.has("announcements"),
      updated_at: new Date().toISOString(),
    };
    try {
      const supabase = getSupabaseBrowserClient();
      const { data, error: saveError } = await supabase
        .from("notification_preferences")
        .upsert(nextPreferences)
        .select("*")
        .single();
      if (saveError) throw saveError;
      const { error: consentError } = await supabase
        .from("profiles")
        .update({ marketing_consent: nextPreferences.email_enabled && nextPreferences.announcements })
        .eq("id", user.id);
      if (consentError) throw consentError;
      setPreferences(data);
      setEmailOptIn(data.email_enabled);
      setMessage("تم تحديث تفضيلات الإشعارات.");
    } catch (saveError) {
      setError(getErrorMessage(saveError));
    } finally {
      setSavingPreferences(false);
    }
  }

  async function sendTestEmail() {
    if (!user?.email || !preferences?.email_enabled) {
      setError("فعّل البريد الإلكتروني أولًا لتجربة الإشعار.");
      return;
    }
    setSendingTest(true);
    setError("");
    setMessage("");
    try {
      const supabase = getSupabaseBrowserClient();
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      if (sessionError) throw sessionError;
      const token = sessionData.session?.access_token;
      if (!token) throw new Error("انتهت جلستك. سجّل الدخول من جديد.");
      const response = await fetch("/api/notifications/email", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ action: "test" }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "تعذر إرسال رسالة الاختبار.");
      setMessage(`أرسلنا رسالة اختبار إلى ${user.email}.`);
    } catch (sendError) {
      setError(getErrorMessage(sendError));
    } finally {
      setSendingTest(false);
    }
  }

  async function signOut() {
    const { error: signOutError } = await getSupabaseBrowserClient().auth.signOut();
    if (signOutError) setError(getErrorMessage(signOutError));
    else router.push("/");
  }

  async function respondToInvitation(item: IncomingInvitation, accept: boolean) {
    setRespondingInvitation(item.invitation.id);
    setError("");
    setMessage("");
    try {
      const { error: responseError } = await getSupabaseBrowserClient().rpc("respond_to_team_invitation", {
        p_invitation_id: item.invitation.id,
        p_accept: accept,
      });
      if (responseError) throw responseError;
      setInvitations((current) => current.filter(({ invitation }) => invitation.id !== item.invitation.id));
      const invitedTeam = item.team;
      if (accept && invitedTeam) setTeams((current) => current.some((team) => team.id === invitedTeam.id) ? current : [...current, invitedTeam]);
      setMessage(accept ? `انضممت إلى فريق ${item.team?.name ?? ""}.` : "تم رفض دعوة الفريق.");
    } catch (responseError) {
      setError(getErrorMessage(responseError));
    } finally {
      setRespondingInvitation(null);
    }
  }

  async function markNotificationRead(notification: Notification) {
    if (notification.is_read) return;
    const { error: readError } = await getSupabaseBrowserClient().rpc("mark_notifications_read", {
      p_notification_ids: [notification.id],
    });
    if (readError) {
      setError(getErrorMessage(readError));
      return;
    }
    setNotifications((current) => current.map((item) => item.id === notification.id ? { ...item, is_read: true } : item));
  }

  if (loading) {
    return <main className="dashboard-loading" dir="rtl"><LoaderCircle className="loading-spinner" size={25} /> جارٍ تحميل لوحة التحكم...</main>;
  }

  if (!user) {
    return (
      <main className="dashboard-auth" dir="rtl">
        <div className="dashboard-auth-card">
          <span className="dashboard-emblem"><CircleUserRound size={23} /></span>
          <span className="dashboard-kicker">مساحتك في جراند إكس</span>
          <h1>سجّل الدخول لمتابعة رحلتك</h1>
          <p>لوحة اللاعب تعرض بطولاتك وفرقك وتفضيلات التنبيهات بشكل خاص وآمن.</p>
          <Link className="dashboard-primary" href="/">العودة وتسجيل الدخول <ArrowUpLeft size={16} /></Link>
        </div>
      </main>
    );
  }

  return (
    <main className="dashboard-page" dir="rtl">
      <header className="dashboard-topbar">
        <Link className="dashboard-brand" href="/" aria-label="GrandX الرئيسية"><span>G<span>X</span></span><b>GRAND<span>X</span></b></Link>
        <nav className="dashboard-topnav" aria-label="التنقل بين اللوحات">
          <Link className="dashboard-nav-link dashboard-nav-active" href="/dashboard" aria-current="page">لوحتي</Link>
          <Link className="dashboard-nav-link" href="/tournaments">البطولات</Link>
          <Link className="dashboard-nav-link" href="/teams">الفرق</Link>
          <Link className="dashboard-nav-link" href="/players">اللاعبون</Link>
          <Link className="dashboard-nav-link" href="/news">الأخبار</Link>
        </nav>
        <div className="dashboard-account">
          <span className="dashboard-user-avatar">{displayName.slice(0, 1).toUpperCase()}</span>
          <span className="dashboard-user-copy"><strong>{displayName}</strong><small>{user.email}</small></span>
          <button className="dashboard-icon-action" onClick={() => void signOut()} aria-label="تسجيل الخروج"><LogOut size={17} /></button>
        </div>
      </header>

      <div className="dashboard-container">
        <div className="dashboard-breadcrumb"><Link href="/">جراند إكس</Link><ChevronLeft size={14} /><strong>لوحة اللاعب</strong></div>
        <section className="dashboard-welcome">
          <div className="welcome-orbit" />
          <span className="dashboard-kicker"><Sparkles size={14} /> مساحتك الخاصة</span>
          <h1>أهلًا بعودتك، <span>{displayName}</span></h1>
          <p>تابع بطولاتك، طوّر ملفك، وخلك قريب من كل جديد في الساحة.</p>
          <div className="welcome-actions">
            <Link className="dashboard-primary" href="/tournaments">استكشف البطولات <ArrowUpLeft size={15} /></Link>
            <Link className="dashboard-quiet-action" href="/onboarding">أكمل ملفك الشخصي <ChevronLeft size={15} /></Link>
          </div>
          <div className="welcome-rank"><span><Shield size={16} /></span><small>عضو مجتمع</small><strong>GrandX Player</strong></div>
        </section>

        {error && <div className="dashboard-alert dashboard-alert-error" role="alert">{error}</div>}
        {message && <div className="dashboard-alert dashboard-alert-success" role="status"><CheckCircle2 size={16} />{message}</div>}

        <section className="dashboard-stat-grid" aria-label="إحصائيات اللاعب">
          <article className="dashboard-stat-card"><span className="stat-icon stat-lime"><Trophy size={18} /></span><span>بطولات مسجّل بها</span><strong>{registrations.length}</strong><small>مشاركاتك في الساحة</small></article>
          <article className="dashboard-stat-card"><span className="stat-icon stat-purple"><UsersRound size={18} /></span><span>فرقك</span><strong>{teams.length}</strong><small>فرق أنشأتها</small></article>
          <article className="dashboard-stat-card"><span className="stat-icon stat-orange"><Heart size={18} /></span><span>بطولات محفوظة</span><strong>{savedCount}</strong><small>قائمتك للمراجعة لاحقًا</small></article>
          <article className="dashboard-stat-card"><span className="stat-icon stat-blue"><CircleUserRound size={18} /></span><span>اكتمال الملف</span><strong>{profileCompletion}%</strong><small>أضف معلوماتك لتتعرف عليك الفرق</small></article>
        </section>

        <div className="dashboard-content-grid">
          <div className="dashboard-main-column">
            <section className="dashboard-panel" id="profile">
              <div className="dashboard-panel-heading">
                <div><span className="dashboard-kicker">هويتك في المجتمع</span><h2>ملف اللاعب</h2><p>أكمل معلوماتك لتظهر بشكل أفضل للفرق والمجتمع.</p></div>
                <span className="profile-progress">{profileCompletion}% مكتمل</span>
              </div>
              <div className="profile-progress-track"><span style={{ width: `${profileCompletion}%` }} /></div>
              <form className="dashboard-form" onSubmit={saveProfile}>
                <label>الاسم الظاهر<input name="display_name" required maxLength={60} defaultValue={profile?.display_name ?? displayName} placeholder="اسمك في المجتمع" /></label>
                <label>اسم المستخدم<input name="username" maxLength={30} defaultValue={profile?.username ?? ""} placeholder="@اسم_المستخدم" dir="ltr" /></label>
                <label>المدينة<input name="city" maxLength={60} defaultValue={profile?.city ?? ""} placeholder="مثال: رام الله" /></label>
                <fieldset className="game-preferences">
                  <legend>ألعابك المفضلة</legend>
                  <div className="dashboard-game-options">
                    {gameOptions.map((game) => (
                      <label key={game} className="dashboard-check-chip">
                        <input type="checkbox" name="favorite_games" value={game} defaultChecked={favoriteGames.includes(game)} />
                        <span><Gamepad2 size={14} />{game}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
                <button className="dashboard-primary" type="submit" disabled={savingProfile}>{savingProfile ? "جارٍ الحفظ..." : "حفظ الملف"} <ArrowUpLeft size={15} /></button>
              </form>
            </section>

            <section className="dashboard-panel">
              <div className="dashboard-panel-heading">
                <div><span className="dashboard-kicker">منافساتك القادمة</span><h2>بطولات مقترحة لك</h2><p>الأقرب موعدًا من البطولات المتاحة في GrandX.</p></div>
                <Link className="dashboard-inline-link" href="/tournaments">كل البطولات <ArrowUpLeft size={14} /></Link>
              </div>
              {upcomingTournaments.length ? (
                <div className="dashboard-tournament-list">
                  {upcomingTournaments.map((tournament) => {
                    const isRegistered = registrationIds.has(tournament.id);
                    return (
                      <article className="dashboard-tournament-row" key={tournament.id}>
                        <span className={`dashboard-game-mark ${tournament.art}`}>{tournament.mark}</span>
                        <span className="dashboard-tournament-copy"><small>{tournament.game}</small><strong>{tournament.name}</strong><span><CalendarDays size={13} />{new Intl.DateTimeFormat("ar-PS", { day: "numeric", month: "short" }).format(new Date(tournament.starts_at))} · {tournament.status}</span></span>
                        <span className="dashboard-prize">${tournament.prize_amount.toLocaleString("en-US")}</span>
                        <span className={`dashboard-status ${isRegistered ? "dashboard-status-registered" : ""}`}>{isRegistered ? "مسجّل" : "متاح"}</span>
                      </article>
                    );
                  })}
                </div>
              ) : (
                <div className="dashboard-empty-state"><Trophy size={21} /><strong>لا توجد بطولات قادمة حاليًا</strong><span>ستظهر هنا البطولات التي تناسب ألعابك المفضلة.</span></div>
              )}
            </section>

            <section className="dashboard-panel">
              <div className="dashboard-panel-heading">
                <div><span className="dashboard-kicker">آخر نشاط</span><h2>مشاركاتك الأخيرة</h2></div>
                <span className="dashboard-muted-count">{registrations.length} مشاركة</span>
              </div>
              {registrations.length ? (
                <div className="dashboard-activity-list">
                  {registrations.slice(0, 4).map((registration) => (
                    <div className="dashboard-activity-row" key={registration.id}>
                      <span className="activity-icon"><Trophy size={15} /></span>
                      <span><strong>سجّلت في {tournamentNames.get(registration.tournament_id) ?? "بطولة"}</strong><small>{new Intl.DateTimeFormat("ar-PS", { dateStyle: "medium" }).format(new Date(registration.created_at))}</small></span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="dashboard-empty-state"><CalendarDays size={21} /><strong>بداية رحلتك هنا</strong><span>سجّل في بطولة لتظهر مشاركاتك ونشاطاتك القادمة.</span><Link href="/tournaments">تصفّح البطولات <ArrowUpLeft size={14} /></Link></div>
              )}
            </section>
          </div>

          <aside className="dashboard-side-column">
            <section className="dashboard-panel dashboard-profile-card">
              <span className="dashboard-avatar-large">{displayName.slice(0, 1).toUpperCase()}</span>
              <span className="dashboard-profile-name">{displayName}</span>
              <span className="dashboard-profile-handle">{profile?.username ? `@${profile.username}` : "أضف اسم المستخدم إلى ملفك"}</span>
              <span className="dashboard-profile-location">{profile?.city || "أضف مدينتك"} <span>·</span> {emailEnabledLabel(preferences)}</span>
              <Link className="dashboard-secondary-action" href="/onboarding">استكمل الإعداد <ArrowUpLeft size={14} /></Link>
            </section>

            <section className="dashboard-panel dashboard-notification-panel" id="notifications">
              <div className="dashboard-panel-heading">
                <div><span className="dashboard-kicker"><Bell size={13} /> ابقَ على اطلاع</span><h2>إشعارات البريد</h2></div>
                <Mail size={18} className="dashboard-heading-icon" />
              </div>
              <p className="dashboard-panel-description">اختر ما تريد استلامه على بريدك الإلكتروني. يمكنك تغيير ذلك بأي وقت.</p>
              <form className="dashboard-preference-form" onSubmit={savePreferences}>
                {[
                  ["email_enabled", "تفعيل الإشعارات عبر البريد", "السماح بإرسال التنبيهات إلى بريد حسابك"],
                  ["tournament_updates", "تحديثات البطولات", "تأكيد التسجيل والتغييرات المهمة"],
                  ["team_updates", "تحديثات الفرق", "دعوات الفريق وأخبار نشاطه"],
                  ["announcements", "أخبار وإعلانات المجتمع", "رسائل وفعاليات GrandX الجديدة"],
                ].map(([name, title, description]) => (
                  <label className="preference-row" key={name}>
                    <span><strong>{title}</strong><small>{description}</small></span>
                    <input
                      type="checkbox"
                      name={name}
                      defaultChecked={name !== "email_enabled" && (preferences?.[name as keyof Preferences] === true || (!preferences && defaultPreferences[name as keyof typeof defaultPreferences]))}
                      checked={name === "email_enabled" ? emailOptIn : undefined}
                      onChange={name === "email_enabled" ? (event) => setEmailOptIn(event.currentTarget.checked) : undefined}
                      disabled={name !== "email_enabled" && !emailOptIn}
                    />
                  </label>
                ))}
                <button className="dashboard-secondary-action dashboard-full-button" type="submit" disabled={savingPreferences}>{savingPreferences ? "جارٍ الحفظ..." : "حفظ التفضيلات"}</button>
              </form>
              <button className="dashboard-test-email" type="button" onClick={() => void sendTestEmail()} disabled={sendingTest || !preferences?.email_enabled}>
                {sendingTest ? <LoaderCircle size={14} className="loading-spinner" /> : <Mail size={14} />}
                {sendingTest ? "جارٍ إرسال الاختبار..." : "أرسل رسالة اختبار"}
              </button>
            </section>

            <section className="dashboard-panel dashboard-team-panel">
              <div className="dashboard-panel-heading"><div><span className="dashboard-kicker">مجتمعك</span><h2>فرقك</h2></div><UsersRound size={18} className="dashboard-heading-icon" /></div>
              {teams.length ? teams.map((team) => <div className="dashboard-team-row" key={team.id}><span>{team.name.slice(0, 2).toUpperCase()}</span><strong>{team.name}</strong><small>{team.game}</small></div>) : <div className="dashboard-empty-compact">لم تنضم أو تنشئ فريقًا بعد.</div>}
              <Link className="dashboard-secondary-action dashboard-full-button" href="/teams">اكتشف الفرق <ArrowUpLeft size={14} /></Link>
            </section>

            <section className="dashboard-panel" id="platform-notifications">
              <div className="dashboard-panel-heading"><div><span className="dashboard-kicker">تنبيهات الحساب</span><h2>إشعارات المنصة</h2></div><Bell size={18} className="dashboard-heading-icon" /></div>
              {notifications.length ? <div className="dashboard-platform-notifications">{notifications.map((notification) => <article className={notification.is_read ? "is-read" : ""} key={notification.id}>
                <span><strong>{notification.title}</strong><small>{notification.body}</small><time>{new Intl.DateTimeFormat("ar-PS", { dateStyle: "medium" }).format(new Date(notification.created_at))}</time></span>
                {!notification.is_read && <button className="dashboard-quiet-action" type="button" onClick={() => void markNotificationRead(notification)}>تمييز كمقروء</button>}
              </article>)}</div> : <div className="dashboard-empty-compact">لا توجد إشعارات جديدة.</div>}
            </section>

            {invitations.length > 0 && <section className="dashboard-panel">
              <div className="dashboard-panel-heading"><div><span className="dashboard-kicker">دعوات الفرق</span><h2>بانتظار ردّك ({invitations.length})</h2></div><UsersRound size={18} className="dashboard-heading-icon" /></div>
              <div className="dashboard-invitation-list">
                {invitations.map((item) => <article className="dashboard-invitation" key={item.invitation.id}>
                  <span><strong>{item.team?.name ?? "دعوة فريق"}</strong><small>{item.team?.game ?? "فريق في مجتمع GrandX"}</small></span>
                  {item.team && <Link href={`/teams/${item.team.id}`}>التفاصيل</Link>}
                  <div>
                    <button className="dashboard-primary" type="button" onClick={() => void respondToInvitation(item, true)} disabled={respondingInvitation === item.invitation.id}>{respondingInvitation === item.invitation.id ? "جارٍ..." : "قبول"}</button>
                    <button className="dashboard-secondary-action" type="button" onClick={() => void respondToInvitation(item, false)} disabled={respondingInvitation === item.invitation.id}>رفض</button>
                  </div>
                </article>)}
              </div>
            </section>}
          </aside>
        </div>

        <footer className="dashboard-footer"><Link href="/">GRAND<span>X</span></Link><span>مساحتك في مجتمع الألعاب الفلسطيني.</span><Link href="/" className="dashboard-footer-link">العودة للموقع <ChevronLeft size={13} /></Link></footer>
      </div>
    </main>
  );
}
