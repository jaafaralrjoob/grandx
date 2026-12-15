"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useParams } from "next/navigation";
import { Suspense } from "react";
import Link from "next/link";
import type { User } from "@supabase/supabase-js";
import { PortalShell } from "@/components/portal-shell";
import type { Database } from "@/lib/database.types";
import { getSupabaseBrowserClient } from "@/lib/supabase";

type Team = Pick<Database["public"]["Tables"]["teams"]["Row"], "id" | "name" | "game" | "points" | "created_at" | "slug" | "tag" | "description" | "logo_url" | "cover_url" | "city" | "country" | "accepting_members" | "status" | "updated_at">;
type Member = Database["public"]["Tables"]["team_members"]["Row"];
type JoinRequest = Database["public"]["Tables"]["team_join_requests"]["Row"];
type PublicMember = Pick<Database["public"]["Tables"]["profiles"]["Row"], "id" | "display_name" | "username" | "avatar_url">;

function messageFrom(error: unknown): string {
  if (error instanceof Error) return error.message;
  return "تعذر إكمال العملية. حاول مرة أخرى.";
}

function TeamProfileContent() {
  const { id } = useParams<{ id: string }>();
  const teamId = Number(id);
  const [team, setTeam] = useState<Team | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [memberProfiles, setMemberProfiles] = useState<PublicMember[]>([]);
  const [requests, setRequests] = useState<JoinRequest[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [isCaptain, setIsCaptain] = useState(false);
  const [hasRequested, setHasRequested] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    async function loadTeam() {
      if (!Number.isSafeInteger(teamId) || teamId < 1) {
        setError("معرّف الفريق غير صالح.");
        setLoading(false);
        return;
      }
      try {
        const supabase = getSupabaseBrowserClient();
        const [{ data: sessionData, error: sessionError }, teamResult, memberResult] = await Promise.all([
          supabase.auth.getSession(),
          supabase.from("teams")
            .select("id,name,game,points,created_at,slug,tag,description,logo_url,cover_url,city,country,accepting_members,status,updated_at")
            .eq("id", teamId)
            .maybeSingle(),
          supabase.from("team_members").select("*").eq("team_id", teamId).eq("status", "active").order("joined_at"),
        ]);
        if (sessionError) throw sessionError;
        if (teamResult.error) throw teamResult.error;
        if (memberResult.error) throw memberResult.error;
        const currentUser = sessionData.session?.user ?? null;
        const memberIds = memberResult.data.map((member) => member.user_id);
        const profileResult = memberIds.length
          ? await supabase.from("profiles").select("id,display_name,username,avatar_url").in("id", memberIds)
          : { data: [], error: null };
        if (profileResult.error) throw profileResult.error;

        let captain = false;
        let requested = false;
        let pendingRequests: JoinRequest[] = [];
        if (currentUser) {
          captain = memberResult.data.some((member) => member.user_id === currentUser.id && member.role === "captain");
          const ownRequestResult = await supabase.from("team_join_requests")
            .select("*")
            .eq("team_id", teamId)
            .eq("user_id", currentUser.id)
            .eq("status", "pending")
            .maybeSingle();
          if (ownRequestResult.error) throw ownRequestResult.error;
          requested = Boolean(ownRequestResult.data);
          if (captain) {
            const requestsResult = await supabase.from("team_join_requests")
              .select("*")
              .eq("team_id", teamId)
              .eq("status", "pending")
              .order("created_at", { ascending: true });
            if (requestsResult.error) throw requestsResult.error;
            pendingRequests = requestsResult.data;
          }
        }
        if (!active) return;
        setUser(currentUser);
        setTeam(teamResult.data);
        setMembers(memberResult.data);
        setMemberProfiles(profileResult.data);
        setIsCaptain(captain);
        setHasRequested(requested);
        setRequests(pendingRequests);
      } catch (loadError) {
        if (active) setError(messageFrom(loadError));
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadTeam();
    return () => { active = false; };
  }, [teamId]);

  const profilesById = useMemo(() => new Map(memberProfiles.map((profile) => [profile.id, profile])), [memberProfiles]);

  async function submitJoinRequest() {
    if (!user || !team) {
      setMessage("سجّل الدخول قبل طلب الانضمام.");
      return;
    }
    setError("");
    setMessage("");
    const { error: requestError } = await getSupabaseBrowserClient()
      .rpc("request_to_join_team", { p_team_id: team.id, p_message: "" });
    if (requestError) {
      setError(messageFrom(requestError));
      return;
    }
    setHasRequested(true);
    setMessage("تم إرسال طلبك إلى قائد الفريق.");
  }

  async function invitePlayer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!team) return;
    const form = event.currentTarget;
    const username = String(new FormData(form).get("username") ?? "").trim().replace(/^@/, "");
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const { error: inviteError } = await getSupabaseBrowserClient()
        .rpc("invite_team_member", { p_team_id: team.id, p_username: username, p_message: "" });
      if (inviteError) throw inviteError;
      form.reset();
      setMessage(`أُرسلت دعوة إلى @${username}.`);
    } catch (inviteError) {
      setError(messageFrom(inviteError));
    } finally {
      setSaving(false);
    }
  }

  async function reviewRequest(request: JoinRequest, status: "approved" | "rejected") {
    setError("");
    setMessage("");
    const { error: reviewError } = await getSupabaseBrowserClient()
      .rpc("review_team_join_request", { p_request_id: request.id, p_status: status });
    if (reviewError) {
      setError(messageFrom(reviewError));
      return;
    }
    setRequests((current) => current.filter((item) => item.id !== request.id));
    setMessage(status === "approved" ? "تم قبول طلب الانضمام." : "تم رفض طلب الانضمام.");
  }

  async function saveTeam(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!team) return;
    const formData = new FormData(event.currentTarget);
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const { data, error: updateError } = await getSupabaseBrowserClient()
        .from("teams")
        .update({
          name: String(formData.get("name") ?? "").trim(),
          tag: String(formData.get("tag") ?? "").trim().toUpperCase(),
          game: String(formData.get("game") ?? "").trim(),
          city: String(formData.get("city") ?? "").trim(),
          description: String(formData.get("description") ?? "").trim(),
          accepting_members: formData.has("accepting_members"),
          updated_at: new Date().toISOString(),
        })
        .eq("id", team.id)
        .select("id,name,game,points,created_at,slug,tag,description,logo_url,cover_url,city,country,accepting_members,status,updated_at")
        .single();
      if (updateError) throw updateError;
      setTeam(data);
      setMessage("تم حفظ بيانات الفريق.");
    } catch (updateError) {
      setError(messageFrom(updateError));
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <PortalShell title="صفحة الفريق"><div className="dashboard-empty-state">جارٍ تحميل بيانات الفريق...</div></PortalShell>;
  }
  if (error && !team) {
    return <PortalShell title="صفحة الفريق"><div className="dashboard-alert dashboard-alert-error" role="alert">{error}</div><Link href="/teams">العودة إلى دليل الفرق</Link></PortalShell>;
  }
  if (!team) {
    return <PortalShell title="الفريق غير موجود"><p>قد يكون الفريق غير نشط أو أن الرابط غير صحيح.</p><Link href="/teams">العودة إلى دليل الفرق</Link></PortalShell>;
  }

  return (
    <PortalShell title={team.name} subtitle={`${team.game} · ${team.city || "فلسطين"} · ${team.points.toLocaleString("ar-PS")} نقطة`}>
      {error && <div className="dashboard-alert dashboard-alert-error" role="alert">{error}</div>}
      {message && <div className="dashboard-alert dashboard-alert-success" role="status">{message}</div>}
      <div className="portal-team-summary">
        <div className="portal-card-mark">{(team.tag || team.name.slice(0, 2)).toUpperCase()}</div>
        <div><span className="dashboard-kicker">{team.accepting_members ? "يقبل أعضاء جدد" : "الانضمام مغلق"}</span><h2>{team.name} {team.tag && <small>{team.tag}</small>}</h2><p>{team.description || "لم يضف الفريق نبذة بعد."}</p></div>
        {team.accepting_members && !isCaptain && <button className="dashboard-primary" onClick={() => void submitJoinRequest()} disabled={!user || hasRequested || members.some((member) => member.user_id === user?.id)}>{hasRequested ? "طلبك قيد المراجعة" : user ? "طلب الانضمام" : "سجّل الدخول للانضمام"}</button>}
      </div>

      <section className="portal-section">
        <div className="dashboard-panel-heading"><div><span className="dashboard-kicker">اللاعبون</span><h2>أعضاء الفريق ({members.length})</h2></div></div>
        {members.length ? <div className="portal-member-list">{members.map((member) => {
          const profile = profilesById.get(member.user_id);
          const displayName = profile?.display_name || (profile?.username ? `@${profile.username}` : `عضو ${member.user_id.slice(0, 6)}`);
          return <div className="portal-member" key={member.user_id}><span>{displayName.slice(0, 1).toUpperCase()}</span><strong>{displayName}</strong><small>{member.role === "captain" ? "قائد" : member.role === "coach" ? "مدرب" : member.role === "manager" ? "مدير" : member.role === "substitute" ? "بديل" : "لاعب"}</small></div>;
        })}</div> : <div className="dashboard-empty-compact">لا يوجد أعضاء مسجلون بعد.</div>}
      </section>

      {isCaptain && (
        <section className="portal-management-grid">
          <div className="dashboard-panel">
            <div className="dashboard-panel-heading"><div><span className="dashboard-kicker">إدارة الفريق</span><h2>تعديل البيانات</h2></div></div>
            <form className="portal-form" onSubmit={(event) => void saveTeam(event)}>
              <label>اسم الفريق<input name="name" required maxLength={60} defaultValue={team.name} /></label>
              <label>الاختصار<input name="tag" maxLength={8} defaultValue={team.tag} dir="ltr" /></label>
              <label>اللعبة<input name="game" required maxLength={80} defaultValue={team.game} /></label>
              <label>المدينة<input name="city" maxLength={60} defaultValue={team.city} /></label>
              <label className="portal-form-wide">نبذة الفريق<textarea name="description" rows={3} maxLength={500} defaultValue={team.description} /></label>
              <label className="portal-checkbox portal-form-wide"><input type="checkbox" name="accepting_members" defaultChecked={team.accepting_members} /> نستقبل طلبات انضمام</label>
              <button className="dashboard-primary" type="submit" disabled={saving}>{saving ? "جارٍ الحفظ..." : "حفظ التعديلات"}</button>
            </form>
          </div>
          <div className="dashboard-panel">
            <div className="dashboard-panel-heading"><div><span className="dashboard-kicker">استقطاب اللاعبين</span><h2>دعوة لاعب</h2><p>أرسل دعوة باستخدام اسم المستخدم الدقيق.</p></div></div>
            <form className="portal-inline-form" onSubmit={(event) => void invitePlayer(event)}>
              <input name="username" required minLength={3} maxLength={30} pattern="[A-Za-z0-9_]{3,30}" placeholder="اسم المستخدم" dir="ltr" />
              <button className="dashboard-primary" disabled={saving}>إرسال الدعوة</button>
            </form>
            <div className="portal-request-list">
              <h3>طلبات الانضمام المعلّقة ({requests.length})</h3>
              {requests.length ? requests.map((request) => <article className="portal-request" key={request.id}><span>لاعب {request.user_id.slice(0, 8)}</span><div><button className="dashboard-primary" onClick={() => void reviewRequest(request, "approved")}>قبول</button><button className="dashboard-secondary-action" onClick={() => void reviewRequest(request, "rejected")}>رفض</button></div></article>) : <div className="dashboard-empty-compact">لا توجد طلبات تنتظر المراجعة.</div>}
            </div>
          </div>
        </section>
      )}
    </PortalShell>
  );
}

export default function TeamProfilePage() {
  return <Suspense fallback={<PortalShell title="صفحة الفريق"><div className="dashboard-empty-state">جارٍ تحميل بيانات الفريق...</div></PortalShell>}><TeamProfileContent /></Suspense>;
}
