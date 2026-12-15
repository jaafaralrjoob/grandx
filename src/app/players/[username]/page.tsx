"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useParams } from "next/navigation";
import { Suspense } from "react";
import Link from "next/link";
import Image from "next/image";
import type { User } from "@supabase/supabase-js";
import { PortalShell } from "@/components/portal-shell";
import type { Database } from "@/lib/database.types";
import { getSupabaseBrowserClient } from "@/lib/supabase";

type Profile = Pick<Database["public"]["Tables"]["profiles"]["Row"], "id" | "display_name" | "username" | "city" | "favorite_games" | "account_type" | "skill_level" | "interests" | "bio" | "avatar_url" | "social_links">;
type Team = Pick<Database["public"]["Tables"]["teams"]["Row"], "id" | "name" | "game">;

function readLinks(value: Profile["social_links"]): Array<[string, string]> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return [];
  return Object.entries(value).filter((entry): entry is [string, string] => typeof entry[1] === "string" && /^https?:\/\//.test(entry[1]));
}

function PublicPlayerContent() {
  const { username } = useParams<{ username: string }>();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [teams, setTeams] = useState<Team[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    async function loadProfile() {
      try {
        const supabase = getSupabaseBrowserClient();
        const [{ data: sessionData, error: sessionError }, profileResult] = await Promise.all([
          supabase.auth.getSession(),
          supabase.from("profiles")
            .select("id,display_name,username,city,favorite_games,account_type,skill_level,interests,bio,avatar_url,social_links")
            .eq("username", username)
            .eq("is_public", true)
            .maybeSingle(),
        ]);
        if (sessionError) throw sessionError;
        if (profileResult.error) throw profileResult.error;
        const currentUser = sessionData.session?.user ?? null;
        let publicTeams: Team[] = [];
        if (profileResult.data) {
          const membershipsResult = await supabase.from("team_members").select("team_id")
            .eq("user_id", profileResult.data.id).eq("status", "active");
          if (membershipsResult.error) throw membershipsResult.error;
          const teamIds = membershipsResult.data.map((membership) => membership.team_id);
          if (teamIds.length) {
            const teamsResult = await supabase.from("teams").select("id,name,game").in("id", teamIds).eq("status", "active");
            if (teamsResult.error) throw teamsResult.error;
            publicTeams = teamsResult.data;
          }
        }
        if (!active) return;
        setUser(currentUser);
        setProfile(profileResult.data);
        setTeams(publicTeams);
      } catch (loadError) {
        if (active) setError(loadError instanceof Error ? loadError.message : "تعذر تحميل الملف العام.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadProfile();
    return () => { active = false; };
  }, [username]);

  const links = useMemo(() => profile ? readLinks(profile.social_links) : [], [profile]);

  async function reportProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user || !profile) {
      setError("سجّل الدخول للإبلاغ عن ملف.");
      return;
    }
    const form = event.currentTarget;
    const formData = new FormData(form);
    const { error: reportError } = await getSupabaseBrowserClient().from("user_reports").insert({
      reporter_id: user.id,
      target_type: "user",
      target_id: profile.id,
      reason: String(formData.get("reason") ?? ""),
      details: String(formData.get("details") ?? "").trim(),
    });
    if (reportError) {
      setError(reportError.message);
      return;
    }
    form.reset();
    setMessage("تم إرسال البلاغ إلى فريق الدعم.");
  }

  if (loading) return <PortalShell title="ملف اللاعب"><div className="dashboard-empty-state">جارٍ تحميل الملف...</div></PortalShell>;
  if (error && !profile) return <PortalShell title="تعذر تحميل الملف"><div className="dashboard-alert dashboard-alert-error" role="alert">{error}</div><Link href="/players">العودة إلى دليل اللاعبين</Link></PortalShell>;
  if (!profile) return <PortalShell title="ملف غير متاح"><p>الملف غير موجود أو أن صاحبه لا يشاركه علنًا.</p><Link href="/players">العودة إلى دليل اللاعبين</Link></PortalShell>;

  return (
    <PortalShell title={`@${profile.username}`} subtitle={`${profile.account_type} · ${profile.city || "فلسطين"}`}>
      {error && <div className="dashboard-alert dashboard-alert-error" role="alert">{error}</div>}
      {message && <div className="dashboard-alert dashboard-alert-success" role="status">{message}</div>}
      <div className="portal-profile-header">
        <div className="portal-avatar">{profile.avatar_url ? <Image src={profile.avatar_url} alt="" width={84} height={84} unoptimized /> : profile.display_name.slice(0, 1)}</div>
        <div><span className="dashboard-kicker">ملف عام اختياري</span><h2>{profile.display_name}</h2><p>{profile.bio || "لم يضف هذا العضو نبذة بعد."}</p></div>
      </div>
      <div className="portal-profile-grid">
        <section className="dashboard-panel">
          <div className="dashboard-panel-heading"><div><span className="dashboard-kicker">الألعاب والمهارات</span><h2>اهتمامات اللاعب</h2></div></div>
          <p>{profile.favorite_games.length ? profile.favorite_games.join(" · ") : "لم يضف ألعابًا مفضلة."}</p>
          <p>مستوى المهارة: {profile.skill_level ?? "غير محدد"}</p>
          <p>{profile.interests.length ? profile.interests.join(" · ") : "لا توجد اهتمامات مضافة."}</p>
        </section>
        <section className="dashboard-panel">
          <div className="dashboard-panel-heading"><div><span className="dashboard-kicker">مجتمع GrandX</span><h2>الفرق</h2></div></div>
          {teams.length ? teams.map((team) => <Link className="portal-team-link" href={`/teams/${team.id}`} key={team.id}>{team.name}<small>{team.game}</small></Link>) : <div className="dashboard-empty-compact">لا توجد فرق عامة مرتبطة بهذا الملف.</div>}
        </section>
        {links.length > 0 && <section className="dashboard-panel">
          <div className="dashboard-panel-heading"><div><span className="dashboard-kicker">روابط خارجية</span><h2>تابع اللاعب</h2></div></div>
          <div className="portal-social-links">{links.map(([platform, url]) => <a href={url} target="_blank" rel="noreferrer" key={platform}>{platform}</a>)}</div>
        </section>}
      </div>
      {user && user.id !== profile.id && <details className="portal-report">
        <summary>إبلاغ عن هذا الملف</summary>
        <form className="portal-form" onSubmit={(event) => void reportProfile(event)}>
          <label>سبب البلاغ<select name="reason" required><option value="">اختر سببًا</option><option value="harassment">مضايقة أو إساءة</option><option value="impersonation">انتحال شخصية</option><option value="spam">محتوى مزعج</option><option value="other">سبب آخر</option></select></label>
          <label className="portal-form-wide">تفاصيل إضافية<textarea name="details" maxLength={1000} rows={3} /></label>
          <button className="dashboard-secondary-action">إرسال البلاغ</button>
        </form>
      </details>}
    </PortalShell>
  );
}

export default function PublicPlayerPage() {
  return <Suspense fallback={<PortalShell title="ملف اللاعب"><div className="dashboard-empty-state">جارٍ تحميل الملف...</div></PortalShell>}><PublicPlayerContent /></Suspense>;
}
