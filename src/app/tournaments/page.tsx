"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { PortalShell } from "@/components/portal-shell";
import type { Database } from "@/lib/database.types";
import { getSupabaseBrowserClient } from "@/lib/supabase";

type Tournament = Database["public"]["Tables"]["tournaments"]["Row"];

function formattedDate(value: string) {
  return new Intl.DateTimeFormat("ar-PS", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

export default function TournamentDirectoryPage() {
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [gameFilter, setGameFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function loadTournaments() {
      try {
        const { data, error: queryError } = await getSupabaseBrowserClient()
          .from("tournaments")
          .select("*")
          .eq("is_published", true)
          .neq("status", "مسودة")
          .order("starts_at", { ascending: true });
        if (queryError) throw queryError;
        if (active) setTournaments(data);
      } catch (loadError) {
        if (active) setError(loadError instanceof Error ? loadError.message : "تعذر تحميل البطولات.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadTournaments();
    return () => { active = false; };
  }, []);

  const games = useMemo(() => [...new Set(tournaments.map((tournament) => tournament.game))].sort(), [tournaments]);
  const visibleTournaments = useMemo(
    () => tournaments.filter((tournament) => gameFilter === "all" || tournament.game === gameFilter),
    [gameFilter, tournaments],
  );

  return (
    <PortalShell title="البطولات" subtitle="تصفّح البطولات المنشورة وسجّل للمنافسة.">
      {error && <div className="dashboard-alert dashboard-alert-error" role="alert">{error}</div>}
      <div className="portal-toolbar portal-tournament-toolbar">
        <span className="portal-directory-count">{tournaments.length} بطولة منشورة</span>
        <select aria-label="تصفية حسب اللعبة" value={gameFilter} onChange={(event) => setGameFilter(event.currentTarget.value)}>
          <option value="all">كل الألعاب</option>
          {games.map((game) => <option key={game} value={game}>{game}</option>)}
        </select>
      </div>
      {loading ? <div className="dashboard-empty-state">جارٍ تحميل البطولات...</div> : visibleTournaments.length ? (
        <div className="portal-tournament-list">
          {visibleTournaments.map((tournament) => (
            <article className="portal-tournament-card" key={tournament.id}>
              <span className="portal-tournament-mark">{tournament.mark}</span>
              <div className="portal-tournament-info">
                <span className="dashboard-kicker">{tournament.game} · {tournament.category}</span>
                <h2><Link href={`/tournaments/${tournament.id}`}>{tournament.name}</Link></h2>
                <p>{tournament.description || `${tournament.mode} · ${tournament.city || "فلسطين"}`}</p>
                <small>{formattedDate(tournament.starts_at)} · {tournament.registered_count}/{tournament.max_participants} مشارك</small>
              </div>
              <div className="portal-tournament-side">
                <strong>{tournament.prize_description || `${tournament.prize_amount.toLocaleString("ar-PS")} ${tournament.prize_amount ? "ج.م" : ""}`}</strong>
                <span className={`portal-tournament-status ${tournament.status === "جارية الآن" ? "is-live" : ""}`}>{tournament.status}</span>
                <Link className="dashboard-primary" href={`/tournaments/${tournament.id}`}>تفاصيل البطولة</Link>
              </div>
            </article>
          ))}
        </div>
      ) : <div className="empty-state"><strong>لا توجد بطولات مطابقة</strong><span>اختر لعبة أخرى أو تابعنا للاطلاع على البطولات القادمة.</span></div>}
    </PortalShell>
  );
}
