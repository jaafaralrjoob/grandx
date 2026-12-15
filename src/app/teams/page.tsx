"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import Image from "next/image";
import type { User } from "@supabase/supabase-js";
import { PortalShell } from "@/components/portal-shell";
import type { Database } from "@/lib/database.types";
import { getSupabaseBrowserClient } from "@/lib/supabase";

type Team = Pick<Database["public"]["Tables"]["teams"]["Row"], "id" | "name" | "game" | "points" | "created_at" | "slug" | "tag" | "description" | "logo_url" | "cover_url" | "city" | "country" | "accepting_members" | "status" | "updated_at">;
type Game = Database["public"]["Tables"]["games"]["Row"];

function messageFrom(error: unknown): string {
  if (error instanceof Error) return error.message;
  return "تعذر إكمال العملية. حاول مرة أخرى.";
}

export default function TeamsDirectoryPage() {
  const [teams, setTeams] = useState<Team[]>([]);
  const [games, setGames] = useState<Game[]>([]);
  const [joinedTeamIds, setJoinedTeamIds] = useState<number[]>([]);
  const [pendingTeamIds, setPendingTeamIds] = useState<number[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [search, setSearch] = useState("");
  const [gameFilter, setGameFilter] = useState("all");
  const [openOnly, setOpenOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    async function loadDirectory() {
      try {
        const supabase = getSupabaseBrowserClient();
        const [{ data: sessionData, error: sessionError }, teamResult, gameResult] = await Promise.all([
          supabase.auth.getSession(),
          supabase.from("teams").select("id,name,game,points,created_at,slug,tag,description,logo_url,cover_url,city,country,accepting_members,status,updated_at").eq("status", "active").order("created_at", { ascending: false }),
          supabase.from("games").select("*").eq("is_active", true).order("name"),
        ]);
        if (sessionError) throw sessionError;
        if (teamResult.error) throw teamResult.error;
        if (gameResult.error) throw gameResult.error;
        const currentUser = sessionData.session?.user ?? null;
        let memberIds: number[] = [];
        let requestIds: number[] = [];
        if (currentUser) {
          const [membersResult, requestsResult] = await Promise.all([
            supabase.from("team_members").select("team_id").eq("user_id", currentUser.id).eq("status", "active"),
            supabase.from("team_join_requests").select("team_id").eq("user_id", currentUser.id).eq("status", "pending"),
          ]);
          if (membersResult.error) throw membersResult.error;
          if (requestsResult.error) throw requestsResult.error;
          memberIds = membersResult.data.map((row) => row.team_id);
          requestIds = requestsResult.data.map((row) => row.team_id);
        }
        if (!active) return;
        setUser(currentUser);
        setTeams(teamResult.data);
        setGames(gameResult.data);
        setJoinedTeamIds(memberIds);
        setPendingTeamIds(requestIds);
      } catch (loadError) {
        if (active) setError(messageFrom(loadError));
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadDirectory();
    return () => { active = false; };
  }, []);

  const visibleTeams = useMemo(() => {
    const term = search.trim().toLocaleLowerCase();
    return teams.filter((team) => (
      (!term || `${team.name} ${team.tag} ${team.description} ${team.city}`.toLocaleLowerCase().includes(term))
      && (gameFilter === "all" || team.game === gameFilter)
      && (!openOnly || team.accepting_members)
    ));
  }, [gameFilter, openOnly, search, teams]);

  async function requestJoin(team: Team) {
    if (!user) {
      setMessage("سجّل الدخول أولًا لإرسال طلب الانضمام.");
      return;
    }
    setError("");
    setMessage("");
    try {
      const { error: requestError } = await getSupabaseBrowserClient()
        .rpc("request_to_join_team", { p_team_id: team.id, p_message: "" });
      if (requestError) throw requestError;
      setPendingTeamIds((current) => [...new Set([...current, team.id])]);
      setMessage(`أُرسل طلبك إلى فريق «${team.name}».`);
    } catch (requestError) {
      setError(messageFrom(requestError));
    }
  }

  async function createTeam(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user) {
      setError("سجّل الدخول قبل إنشاء فريق.");
      return;
    }
    setCreating(true);
    setError("");
    setMessage("");
    const formData = new FormData(event.currentTarget);
    const form = event.currentTarget;
    try {
      const { data, error: insertError } = await getSupabaseBrowserClient()
        .from("teams")
        .insert({
          name: String(formData.get("name") ?? "").trim(),
          tag: String(formData.get("tag") ?? "").trim().toUpperCase(),
          game: String(formData.get("game") ?? ""),
          city: String(formData.get("city") ?? "").trim(),
          description: String(formData.get("description") ?? "").trim(),
          owner_id: user.id,
        })
        .select("id,name,game,points,created_at,slug,tag,description,logo_url,cover_url,city,country,accepting_members,status,updated_at")
        .single();
      if (insertError) throw insertError;
      setTeams((current) => [data, ...current]);
      setJoinedTeamIds((current) => [...new Set([...current, data.id])]);
      form.reset();
      setMessage(`تم إنشاء فريق «${data.name}».`);
    } catch (createError) {
      setError(messageFrom(createError));
    } finally {
      setCreating(false);
    }
  }

  return (
    <PortalShell title="دليل الفرق" subtitle="اكتشف الفرق النشطة، تعرّف على أعضائها، واطلب الانضمام أو أنشئ فريقك.">
      {error && <div className="dashboard-alert dashboard-alert-error" role="alert">{error}</div>}
      {message && <div className="dashboard-alert dashboard-alert-success" role="status">{message}</div>}
      <div className="portal-toolbar">
        <input aria-label="ابحث عن فريق" value={search} onChange={(event) => setSearch(event.currentTarget.value)} placeholder="ابحث بالاسم أو الاختصار أو المدينة" />
        <select aria-label="تصفية حسب اللعبة" value={gameFilter} onChange={(event) => setGameFilter(event.currentTarget.value)}>
          <option value="all">كل الألعاب</option>
          {games.map((game) => <option key={game.id} value={game.name}>{game.name}</option>)}
        </select>
        <label className="portal-checkbox"><input type="checkbox" checked={openOnly} onChange={(event) => setOpenOnly(event.currentTarget.checked)} /> يقبل أعضاء جدد</label>
      </div>
      {loading ? <div className="dashboard-empty-state">جارٍ تحميل الفرق...</div> : visibleTeams.length ? (
        <div className="portal-card-grid">
          {visibleTeams.map((team) => {
            const joined = joinedTeamIds.includes(team.id);
            const pending = pendingTeamIds.includes(team.id);
            return (
              <article className="portal-card" key={team.id}>
                <div className="portal-card-mark">{team.logo_url ? <Image src={team.logo_url} alt="" width={50} height={50} unoptimized /> : (team.tag || team.name.slice(0, 2)).toUpperCase()}</div>
                <div className="portal-card-main">
                  <span className="dashboard-kicker">{team.game} · {team.city || "فلسطين"}</span>
                  <h2><Link href={`/teams/${team.id}`}>{team.name}</Link></h2>
                  <p>{team.description || "لا توجد نبذة مضافة بعد."}</p>
                  <small>{team.accepting_members ? "يستقبل طلبات الانضمام" : "الانضمام مغلق"} · {team.points.toLocaleString("ar-PS")} نقطة</small>
                </div>
                <div className="portal-card-actions">
                  <Link className="dashboard-secondary-action" href={`/teams/${team.id}`}>عرض الفريق</Link>
                  {team.accepting_members && !joined && <button className="dashboard-primary" onClick={() => void requestJoin(team)} disabled={pending}>{pending ? "الطلب قيد المراجعة" : "طلب الانضمام"}</button>}
                  {joined && <span className="dashboard-status dashboard-status-registered">عضو بالفريق</span>}
                </div>
              </article>
            );
          })}
        </div>
      ) : <div className="empty-state"><strong>لا توجد فرق تطابق بحثك</strong><span>غيّر الفلاتر أو أنشئ فريقًا جديدًا.</span></div>}
      <section className="dashboard-panel portal-create-panel">
        <div className="dashboard-panel-heading"><div><span className="dashboard-kicker">لديك فريق؟</span><h2>أنشئ صفحة فريقك</h2><p>أضف بياناته الأساسية ليتعرف عليه اللاعبون.</p></div></div>
        <form className="portal-form" onSubmit={(event) => void createTeam(event)}>
          <label>اسم الفريق<input name="name" required minLength={2} maxLength={60} /></label>
          <label>الاختصار<input name="tag" maxLength={8} dir="ltr" /></label>
          <label>اللعبة<select name="game" required>{games.map((game) => <option key={game.id} value={game.name}>{game.name}</option>)}</select></label>
          <label>المدينة<input name="city" maxLength={60} /></label>
          <label className="portal-form-wide">نبذة<input name="description" maxLength={500} /></label>
          <button className="dashboard-primary" type="submit" disabled={creating}>{creating ? "جارٍ الإنشاء..." : "إنشاء الفريق"}</button>
        </form>
      </section>
    </PortalShell>
  );
}
