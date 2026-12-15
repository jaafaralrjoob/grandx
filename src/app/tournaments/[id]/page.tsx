"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useParams } from "next/navigation";
import { Suspense } from "react";
import Link from "next/link";
import type { User } from "@supabase/supabase-js";
import { PortalShell } from "@/components/portal-shell";
import type { Database } from "@/lib/database.types";
import { getSupabaseBrowserClient } from "@/lib/supabase";

type Tournament = Database["public"]["Tables"]["tournaments"]["Row"];
type Rule = Database["public"]["Tables"]["tournament_rules"]["Row"];
type ScheduleItem = Database["public"]["Tables"]["tournament_schedule"]["Row"];
type Update = Database["public"]["Tables"]["tournament_updates"]["Row"];
type Participant = Database["public"]["Tables"]["tournament_participants"]["Row"];
type Result = Database["public"]["Tables"]["tournament_results"]["Row"];
type TeamOption = Pick<Database["public"]["Tables"]["teams"]["Row"], "id" | "name">;
type Registration = Pick<Database["public"]["Tables"]["tournament_registrations"]["Row"], "id" | "status" | "team_id">;
type PublicProfile = Pick<Database["public"]["Tables"]["profiles"]["Row"], "id" | "display_name" | "username">;

function messageFrom(error: unknown) {
  return error instanceof Error ? error.message : "تعذر إكمال العملية. حاول مرة أخرى.";
}

function dateLabel(value: string) {
  return new Intl.DateTimeFormat("ar-PS", { dateStyle: "long", timeStyle: "short" }).format(new Date(value));
}

function TournamentDetailsContent() {
  const { id } = useParams<{ id: string }>();
  const tournamentId = Number(id);
  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [rules, setRules] = useState<Rule[]>([]);
  const [schedule, setSchedule] = useState<ScheduleItem[]>([]);
  const [updates, setUpdates] = useState<Update[]>([]);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [results, setResults] = useState<Result[]>([]);
  const [participantProfiles, setParticipantProfiles] = useState<PublicProfile[]>([]);
  const [participantTeams, setParticipantTeams] = useState<TeamOption[]>([]);
  const [teams, setTeams] = useState<TeamOption[]>([]);
  const [registration, setRegistration] = useState<Registration | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [now, setNow] = useState(0);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    async function loadTournament() {
      if (!Number.isSafeInteger(tournamentId) || tournamentId < 1) {
        setError("معرّف البطولة غير صالح.");
        setLoading(false);
        return;
      }
      try {
        const supabase = getSupabaseBrowserClient();
        const [sessionResult, tournamentResult] = await Promise.all([
          supabase.auth.getSession(),
          supabase.from("tournaments").select("*").eq("id", tournamentId).eq("is_published", true).maybeSingle(),
        ]);
        if (sessionResult.error) throw sessionResult.error;
        if (tournamentResult.error) throw tournamentResult.error;
        const currentUser = sessionResult.data.session?.user ?? null;
        const currentTournament = tournamentResult.data;
        setNow(Date.now());
        if (!currentTournament) {
          if (active) setUser(currentUser);
          return;
        }

        const [rulesResult, scheduleResult, updatesResult, participantResult, resultsResult] = await Promise.all([
          supabase.from("tournament_rules").select("*").eq("tournament_id", tournamentId).order("sort_order"),
          supabase.from("tournament_schedule").select("*").eq("tournament_id", tournamentId).order("sort_order"),
          supabase.from("tournament_updates").select("*").eq("tournament_id", tournamentId).order("created_at", { ascending: false }),
          supabase.from("tournament_participants").select("*").eq("tournament_id", tournamentId).eq("status", "active").order("seed_number"),
          supabase.from("tournament_results").select("*").eq("tournament_id", tournamentId).order("rank"),
        ]);
        for (const result of [rulesResult, scheduleResult, updatesResult, participantResult, resultsResult]) {
          if (result.error) throw result.error;
        }
        if (!rulesResult.data || !scheduleResult.data || !updatesResult.data || !participantResult.data || !resultsResult.data) {
          throw new Error("تعذر تحميل بيانات البطولة كاملة.");
        }

        let currentRegistration: Registration | null = null;
        let captainTeams: TeamOption[] = [];
        if (currentUser) {
          const [registrationResult, captainMemberships] = await Promise.all([
            supabase.from("tournament_registrations").select("id,status,team_id")
              .eq("tournament_id", tournamentId).eq("user_id", currentUser.id).maybeSingle(),
            supabase.from("team_members").select("team_id")
              .eq("user_id", currentUser.id).eq("role", "captain").eq("status", "active"),
          ]);
          if (registrationResult.error) throw registrationResult.error;
          if (captainMemberships.error) throw captainMemberships.error;
          currentRegistration = registrationResult.data;
          const teamIds = captainMemberships.data.map((membership) => membership.team_id);
          if (teamIds.length) {
            const teamResult = await supabase.from("teams").select("id,name").in("id", teamIds).eq("status", "active");
            if (teamResult.error) throw teamResult.error;
            captainTeams = teamResult.data;
          }
        }

        const individualIds = participantResult.data
          .filter((participant): participant is Participant & { user_id: string } => participant.participant_type === "individual" && participant.user_id !== null)
          .map((participant) => participant.user_id);
        const teamIds = participantResult.data
          .filter((participant): participant is Participant & { team_id: number } => participant.participant_type === "team" && participant.team_id !== null)
          .map((participant) => participant.team_id);
        const [profilesResult, teamsResult] = await Promise.all([
          individualIds.length
            ? supabase.from("profiles").select("id,display_name,username").in("id", individualIds)
            : Promise.resolve({ data: [], error: null }),
          teamIds.length
            ? supabase.from("teams").select("id,name").in("id", teamIds)
            : Promise.resolve({ data: [], error: null }),
        ]);
        if (profilesResult.error) throw profilesResult.error;
        if (teamsResult.error) throw teamsResult.error;
        if (!profilesResult.data || !teamsResult.data) throw new Error("تعذر تحميل بيانات المشاركين.");

        if (!active) return;
        setUser(currentUser);
        setTournament(currentTournament);
        setRules(rulesResult.data);
        setSchedule(scheduleResult.data);
        setUpdates(updatesResult.data);
        setParticipants(participantResult.data);
        setResults(resultsResult.data);
        setParticipantProfiles(profilesResult.data);
        setParticipantTeams(teamsResult.data);
        setTeams(captainTeams);
        setRegistration(currentRegistration);
      } catch (loadError) {
        if (active) setError(messageFrom(loadError));
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadTournament();
    return () => { active = false; };
  }, [tournamentId]);

  const profilesById = useMemo(() => new Map(participantProfiles.map((profile) => [profile.id, profile])), [participantProfiles]);
  const teamsById = useMemo(() => new Map(participantTeams.map((team) => [team.id, team.name])), [participantTeams]);
  const canRegister = tournament?.status === "التسجيل مفتوح"
    && tournament.is_published
    && tournament.registered_count < tournament.max_participants
    && (!tournament.registration_deadline || (now > 0 && new Date(tournament.registration_deadline).getTime() >= now));

  async function submitRegistration(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user || !tournament) {
      setError("سجّل الدخول قبل التسجيل في البطولة.");
      return;
    }
    const form = event.currentTarget;
    const formData = new FormData(form);
    const selectedTeam = tournament.category === "فرق" ? Number(formData.get("team_id")) : null;
    if (tournament.category === "فرق" && !teams.some((team) => team.id === selectedTeam)) {
      setError("اختر فريقًا تقوده قبل إرسال طلب التسجيل.");
      return;
    }
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const { data, error: insertError } = await getSupabaseBrowserClient()
        .from("tournament_registrations")
        .insert({
          tournament_id: tournament.id,
          user_id: user.id,
          registration_type: tournament.category === "فرق" ? "team" : "individual",
          team_id: selectedTeam,
          agreement_accepted: formData.get("agreement") === "on",
        })
        .select("id,status,team_id")
        .single();
      if (insertError) throw insertError;
      setRegistration(data);
      setTournament((current) => current ? { ...current, registered_count: current.registered_count + 1 } : current);
      form.reset();
      setMessage("تم إرسال طلب التسجيل وهو بانتظار مراجعة المنظم.");
    } catch (submitError) {
      setError(messageFrom(submitError));
    } finally {
      setSaving(false);
    }
  }

  async function reportTournament(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user || !tournament) return;
    const form = event.currentTarget;
    const formData = new FormData(form);
    setReporting(true);
    setError("");
    setMessage("");
    const { error: reportError } = await getSupabaseBrowserClient().from("user_reports").insert({
      reporter_id: user.id,
      target_type: "tournament",
      target_id: String(tournament.id),
      reason: String(formData.get("reason") ?? ""),
      details: String(formData.get("details") ?? "").trim(),
    });
    if (reportError) setError(messageFrom(reportError));
    else {
      form.reset();
      setMessage("تم إرسال البلاغ إلى فريق الدعم.");
    }
    setReporting(false);
  }

  if (loading) return <PortalShell title="تفاصيل البطولة"><div className="dashboard-empty-state">جارٍ تحميل البطولة...</div></PortalShell>;
  if (error && !tournament) return <PortalShell title="تعذر تحميل البطولة"><div className="dashboard-alert dashboard-alert-error" role="alert">{error}</div><Link href="/tournaments">العودة إلى البطولات</Link></PortalShell>;
  if (!tournament) return <PortalShell title="البطولة غير متاحة"><p>البطولة غير موجودة أو لم تُنشر بعد.</p><Link href="/tournaments">العودة إلى البطولات</Link></PortalShell>;

  const prize = tournament.prize_description
    || (tournament.prize_amount > 0 ? `${tournament.prize_amount.toLocaleString("ar-PS")} دولار أمريكي` : "الجوائز قيد الإعلان");

  return (
    <PortalShell title={tournament.name} subtitle={<Link href="/tournaments">العودة إلى البطولات</Link>}>
      {error && <div className="dashboard-alert dashboard-alert-error" role="alert">{error}</div>}
      {message && <div className="dashboard-alert dashboard-alert-success" role="status">{message}</div>}
      <div className="portal-tournament-hero">
        <div><span className="dashboard-kicker">{tournament.game} · {tournament.category} · {tournament.status}</span><h2>{tournament.name}</h2><p>{tournament.description || `${tournament.mode} · ${tournament.city || "فلسطين"}`}</p></div>
        <div className="portal-tournament-facts"><span><small>موعد البداية</small><strong>{dateLabel(tournament.starts_at)}</strong></span><span><small>الجائزة</small><strong>{prize}</strong></span><span><small>المقاعد</small><strong>{tournament.registered_count}/{tournament.max_participants}</strong></span></div>
      </div>
      {registration ? <div className="portal-registration-status">حالة تسجيلك: <strong>{registration.status === "pending" ? "قيد المراجعة" : registration.status === "approved" ? "مقبول" : registration.status === "waitlisted" ? "قائمة الانتظار" : "مرفوض"}</strong></div>
        : <section className="dashboard-panel portal-register-panel">
          <div className="dashboard-panel-heading"><div><span className="dashboard-kicker">الاشتراك</span><h2>سجّل للمشاركة</h2><p>{!user ? "سجّل الدخول للانضمام إلى البطولة." : !canRegister ? "التسجيل مغلق أو اكتملت المقاعد." : "أرسل طلبك للمنظم لتتم مراجعته."}</p></div></div>
          {user && canRegister && <form className="portal-form" onSubmit={(event) => void submitRegistration(event)}>
            {tournament.category === "فرق" && <label className="portal-form-wide">الفريق الذي تقوده<select name="team_id" required defaultValue=""><option value="" disabled>اختر فريقًا</option>{teams.map((team) => <option value={team.id} key={team.id}>{team.name}</option>)}</select></label>}
            <label className="portal-checkbox portal-form-wide"><input name="agreement" type="checkbox" required /> أوافق على قواعد البطولة وشروط المشاركة.</label>
            <button className="dashboard-primary" type="submit" disabled={saving || (tournament.category === "فرق" && teams.length === 0)}>{saving ? "جارٍ الإرسال..." : tournament.category === "فرق" && teams.length === 0 ? "تحتاج إلى قيادة فريق" : "إرسال طلب التسجيل"}</button>
          </form>}
        </section>}

      <div className="portal-tournament-sections">
        {rules.length > 0 && <section className="dashboard-panel"><div className="dashboard-panel-heading"><div><span className="dashboard-kicker">قبل التسجيل</span><h2>القواعد</h2></div></div><div className="portal-tournament-list-compact">{rules.map((rule) => <article key={rule.id}><strong>{rule.title}</strong><p>{rule.description}</p></article>)}</div></section>}
        {schedule.length > 0 && <section className="dashboard-panel"><div className="dashboard-panel-heading"><div><span className="dashboard-kicker">المواعيد</span><h2>الجدول</h2></div></div><div className="portal-tournament-list-compact">{schedule.map((item) => <article key={item.id}><strong>{item.title}</strong><time>{dateLabel(item.scheduled_at)}</time><p>{item.description}</p></article>)}</div></section>}
        {updates.length > 0 && <section className="dashboard-panel"><div className="dashboard-panel-heading"><div><span className="dashboard-kicker">المستجدات</span><h2>إعلانات البطولة</h2></div></div><div className="portal-tournament-list-compact">{updates.map((update) => <article key={update.id}><strong>{update.title}</strong><p>{update.body}</p></article>)}</div></section>}
        <section className="dashboard-panel"><div className="dashboard-panel-heading"><div><span className="dashboard-kicker">المنافسون</span><h2>المشاركون ({participants.length})</h2></div></div>
          {participants.length ? <div className="portal-participant-list">{participants.map((participant) => {
            const label = participant.participant_type === "team"
              ? teamsById.get(participant.team_id ?? -1) || "فريق مشارك"
              : profilesById.get(participant.user_id ?? "")?.display_name || (profilesById.get(participant.user_id ?? "")?.username ? `@${profilesById.get(participant.user_id ?? "")?.username}` : "لاعب مشارك");
            const result = results.find((item) => item.participant_id === participant.id);
            return <article key={participant.id}><span>{participant.seed_number ?? "—"}</span><strong>{label}</strong>{result && <small>المركز {result.rank}{result.prize ? ` · ${result.prize}` : ""}</small>}</article>;
          })}</div> : <div className="dashboard-empty-compact">ستظهر قائمة المشاركين بعد اعتماد التسجيلات.</div>}
        </section>
      </div>
      {user && <details className="portal-report"><summary>الإبلاغ عن مشكلة في البطولة</summary><form className="portal-form" onSubmit={(event) => void reportTournament(event)}>
        <label>سبب البلاغ<select name="reason" required><option value="">اختر سببًا</option><option value="incorrect_information">معلومات غير صحيحة</option><option value="rule_violation">مخالفة للقواعد</option><option value="other">سبب آخر</option></select></label>
        <label className="portal-form-wide">تفاصيل إضافية<textarea name="details" maxLength={1000} rows={3} /></label>
        <button className="dashboard-secondary-action" type="submit" disabled={reporting}>{reporting ? "جارٍ الإرسال..." : "إرسال البلاغ"}</button>
      </form></details>}
    </PortalShell>
  );
}

export default function TournamentDetailsPage() {
  return <Suspense fallback={<PortalShell title="تفاصيل البطولة"><div className="dashboard-empty-state">جارٍ تحميل البطولة...</div></PortalShell>}><TournamentDetailsContent /></Suspense>;
}
