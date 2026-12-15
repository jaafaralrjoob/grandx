"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpLeft, CalendarDays, MapPin, UsersRound } from "lucide-react";
import { PortalShell } from "@/components/portal-shell";
import type { Database } from "@/lib/database.types";
import { getSupabaseBrowserClient } from "@/lib/supabase";

type Tournament = Database["public"]["Tables"]["tournaments"]["Row"];

function formattedDate(value: string) {
  return new Intl.DateTimeFormat("ar-PS", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

function tournamentTheme(tournament: Tournament) {
  const game = tournament.game.toLocaleLowerCase();
  if (game.includes("valorant")) return "valorant";
  if (game.includes("rocket")) return "rocket";
  if (game.includes("league")) return "league";
  if (game.includes("fc")) return "fc";
  return "default";
}

function prizeLabel(tournament: Tournament) {
  return tournament.prize_description
    || (tournament.prize_amount > 0 ? `${tournament.prize_amount.toLocaleString("ar-PS")} دولار` : "الجوائز قيد الإعلان");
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
  const featuredTournament = visibleTournaments[0];
  const otherTournaments = visibleTournaments.slice(1);

  return (
    <PortalShell title="البطولات" subtitle="تصفّح البطولات المنشورة وسجّل للمنافسة.">
      {error && <div className="dashboard-alert dashboard-alert-error" role="alert">{error}</div>}
      <section className="competition-browser" aria-label="البطولات المتاحة">
        <div className="competition-toolbar">
          <div className="competition-count"><strong>{visibleTournaments.length.toLocaleString("ar-PS")}</strong><span>{visibleTournaments.length === 1 ? "بطولة متاحة" : "بطولات متاحة"}</span></div>
          <div className="competition-filters" role="group" aria-label="تصفية البطولات حسب اللعبة">
            <button type="button" className={gameFilter === "all" ? "is-selected" : ""} aria-pressed={gameFilter === "all"} onClick={() => setGameFilter("all")}>الكل</button>
            {games.map((game) => (
              <button type="button" className={gameFilter === game ? "is-selected" : ""} aria-pressed={gameFilter === game} key={game} onClick={() => setGameFilter(game)}>{game}</button>
            ))}
          </div>
        </div>
        {loading ? <div className="competition-empty">جارٍ تحميل البطولات...</div> : featuredTournament ? (
          <>
            <article className={`competition-featured competition-${tournamentTheme(featuredTournament)}`}>
              <div className="competition-featured-copy">
                <div className="competition-featured-top"><span>{featuredTournament.status === "جارية الآن" ? "تُقام الآن" : featuredTournament.status === "التسجيل مفتوح" ? "التسجيل متاح" : "ضمن المواعيد القادمة"}</span><span className={`competition-status ${featuredTournament.status === "جارية الآن" ? "is-live" : ""}`}><i />{featuredTournament.status}</span></div>
                <span className="competition-game">{featuredTournament.game} <i /> {featuredTournament.category}</span>
                <h2>{featuredTournament.name}</h2>
                <p>{featuredTournament.description || `${featuredTournament.mode} · ${featuredTournament.city || "فلسطين"}`}</p>
                <div className="competition-facts">
                  <span><CalendarDays size={15} /><small>{formattedDate(featuredTournament.starts_at)}</small></span>
                  <span><UsersRound size={15} /><small>{featuredTournament.registered_count}/{featuredTournament.max_participants} مشارك</small></span>
                  <span><MapPin size={15} /><small>{featuredTournament.city || "فلسطين"}</small></span>
                </div>
                <div className="competition-featured-bottom">
                  <span><small>قيمة الجائزة</small><strong>{prizeLabel(featuredTournament)}</strong></span>
                  <Link href={`/tournaments/${featuredTournament.id}`}>عرض البطولة <ArrowUpLeft size={16} /></Link>
                </div>
              </div>
              <div className="competition-art" aria-hidden="true">
                <span className="competition-art-kicker">ساحة المنافسة</span>
                <strong>{featuredTournament.mark || "GX"}</strong>
                <span className="competition-art-game">{featuredTournament.game}</span>
                <span className="competition-art-index">{new Date(featuredTournament.starts_at).getFullYear()} <i /> PALESTINE</span>
              </div>
            </article>
            {otherTournaments.length > 0 && <div className="competition-list-heading"><h2>مواعيد أخرى</h2><span>مرتّبة حسب موعد البداية</span></div>}
            <div className="competition-grid">
              {otherTournaments.map((tournament) => (
                <article className={`competition-card competition-${tournamentTheme(tournament)}`} key={tournament.id}>
                  <div className="competition-card-mark">{tournament.mark || "GX"}</div>
                  <div className="competition-card-main">
                    <span className="competition-game">{tournament.game} <i /> {tournament.category}</span>
                    <h3><Link href={`/tournaments/${tournament.id}`}>{tournament.name}</Link></h3>
                    <p><CalendarDays size={14} />{formattedDate(tournament.starts_at)}</p>
                    <p><UsersRound size={14} />{tournament.registered_count}/{tournament.max_participants} مشارك <i /> {tournament.city || "فلسطين"}</p>
                  </div>
                  <div className="competition-card-side">
                    <span className={`competition-status ${tournament.status === "جارية الآن" ? "is-live" : ""}`}><i />{tournament.status}</span>
                    <strong>{prizeLabel(tournament)}</strong>
                    <Link href={`/tournaments/${tournament.id}`} aria-label={`تفاصيل ${tournament.name}`}>التفاصيل <ArrowUpLeft size={15} /></Link>
                  </div>
                </article>
              ))}
            </div>
          </>
        ) : <div className="competition-empty"><strong>{loading ? "جارٍ تحميل البطولات..." : "لا توجد بطولات مطابقة"}</strong><span>جرّب اختيار لعبة أخرى، أو عُد لاحقًا لمواعيد جديدة.</span></div>}
      </section>
    </PortalShell>
  );
}
