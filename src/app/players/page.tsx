"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { PortalShell } from "@/components/portal-shell";
import type { Database } from "@/lib/database.types";
import { getSupabaseBrowserClient } from "@/lib/supabase";

type Player = Pick<Database["public"]["Tables"]["profiles"]["Row"], "id" | "display_name" | "username" | "city" | "favorite_games" | "account_type" | "skill_level" | "avatar_url">;

const accountLabels: Record<Player["account_type"], string> = {
  player: "لاعب",
  streamer: "صانع محتوى",
  developer: "مطور ألعاب",
  designer: "مصمم",
  organizer: "منظم بطولات",
  company: "شركة",
  university: "جامعة",
};

export default function PlayersDirectoryPage() {
  const [players, setPlayers] = useState<Player[]>([]);
  const [search, setSearch] = useState("");
  const [gameFilter, setGameFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function loadPlayers() {
      try {
        const { data, error: queryError } = await getSupabaseBrowserClient()
          .from("profiles")
          .select("id,display_name,username,city,favorite_games,account_type,skill_level,avatar_url")
          .eq("is_public", true)
          .order("display_name")
          .limit(100);
        if (queryError) throw queryError;
        if (active) setPlayers(data);
      } catch (loadError) {
        if (active) setError(loadError instanceof Error ? loadError.message : "تعذر تحميل ملفات اللاعبين.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadPlayers();
    return () => { active = false; };
  }, []);

  const games = useMemo(() => [...new Set(players.flatMap((player) => player.favorite_games))].sort(), [players]);
  const visiblePlayers = useMemo(() => {
    const term = search.trim().toLocaleLowerCase();
    return players.filter((player) => (
      (!term || `${player.display_name} ${player.username} ${player.city} ${accountLabels[player.account_type]}`.toLocaleLowerCase().includes(term))
      && (gameFilter === "all" || player.favorite_games.includes(gameFilter))
    ));
  }, [gameFilter, players, search]);

  return (
    <PortalShell title="دليل اللاعبين" subtitle="اكتشف ملفات الأعضاء الذين اختاروا مشاركتها علنًا.">
      {error && <div className="dashboard-alert dashboard-alert-error" role="alert">{error}</div>}
      <div className="portal-toolbar">
        <input aria-label="ابحث عن لاعب" value={search} onChange={(event) => setSearch(event.currentTarget.value)} placeholder="ابحث بالاسم أو اسم المستخدم أو المدينة" />
        <select aria-label="تصفية حسب اللعبة" value={gameFilter} onChange={(event) => setGameFilter(event.currentTarget.value)}>
          <option value="all">كل الألعاب</option>
          {games.map((game) => <option key={game} value={game}>{game}</option>)}
        </select>
      </div>
      {loading ? <div className="dashboard-empty-state">جارٍ تحميل ملفات اللاعبين...</div> : visiblePlayers.length ? (
        <div className="portal-card-grid">
          {visiblePlayers.map((player) => (
            <article className="portal-card" key={player.id}>
              <div className="portal-card-mark">{player.avatar_url ? <Image src={player.avatar_url} alt="" width={50} height={50} unoptimized /> : player.display_name.slice(0, 1)}</div>
              <div className="portal-card-main">
                <span className="dashboard-kicker">{accountLabels[player.account_type]} · {player.city || "فلسطين"}</span>
                <h2>{player.display_name}</h2>
                <p dir="ltr">@{player.username}</p>
                <small>{player.favorite_games.length ? player.favorite_games.join(" · ") : "لم يضف ألعابًا بعد"}{player.skill_level ? ` · ${player.skill_level}` : ""}</small>
              </div>
              <div className="portal-card-actions">
                <Link className="dashboard-primary" href={`/players/${encodeURIComponent(player.username)}`}>عرض الملف</Link>
              </div>
            </article>
          ))}
        </div>
      ) : <div className="empty-state"><strong>لا توجد ملفات عامة مطابقة</strong><span>يمكن للأعضاء تفعيل ظهور ملفاتهم من صفحة إعداد الملف الشخصي.</span></div>}
    </PortalShell>
  );
}
