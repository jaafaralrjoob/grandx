"use client";

import {
  ArrowDownLeft,
  ArrowLeft,
  ArrowUpLeft,
  ArrowUpRight,
  Bell,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  Crosshair,
  Gamepad2,
  Heart,
  Menu,
  Newspaper,
  Search,
  Shield,
  Sparkles,
  Swords,
  Trophy,
  UsersRound,
  X,
  Zap,
} from "lucide-react";
import { type User } from "@supabase/supabase-js";
import { type FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import type { Database } from "@/lib/database.types";
import { getSupabaseBrowserClient } from "@/lib/supabase";

type Section = "home" | "tournaments" | "teams" | "players" | "news";
type Tournament = {
  id: number;
  name: string;
  game: string;
  date: string;
  prize: string;
  players: string;
  registeredCount: number;
  maxParticipants: number;
  mode: string;
  category: "فردي" | "فرق";
  status: Database["public"]["Tables"]["tournaments"]["Row"]["status"];
  art: string;
  mark: string;
};
type Modal = "signup" | "login" | "register" | "team" | null;
type Team = Pick<Database["public"]["Tables"]["teams"]["Row"], "id" | "name" | "game" | "points" | "slug" | "tag" | "city" | "accepting_members">;
type PublicProfile = Pick<Database["public"]["Tables"]["profiles"]["Row"], "id" | "display_name" | "username" | "city" | "favorite_games" | "account_type" | "skill_level" | "avatar_url">;
type Article = Pick<Database["public"]["Tables"]["articles"]["Row"], "id" | "title" | "slug" | "cover_image" | "category" | "body" | "published_at">;
type Notification = Database["public"]["Tables"]["notifications"]["Row"];
const gameOptions = ["Valorant", "Rocket League", "League of Legends", "EA SPORTS FC 25"];
const accountTypeOptions = [
  ["player", "لاعب"],
  ["streamer", "ستريمر / صانع محتوى"],
  ["developer", "مطور ألعاب"],
  ["designer", "مصمم"],
  ["organizer", "منظم بطولات"],
  ["company", "شركة / متجر"],
  ["university", "جامعة / مؤسسة"],
] as const;
const palestinianCities = ["رام الله", "القدس", "الخليل", "نابلس", "جنين", "طولكرم", "قلقيلية", "بيت لحم", "غزة", "أخرى"];

const navItems: { id: Section; label: string; icon: typeof Trophy }[] = [
  { id: "home", label: "الرئيسية", icon: Sparkles },
  { id: "tournaments", label: "البطولات", icon: Trophy },
  { id: "teams", label: "الفرق", icon: UsersRound },
  { id: "players", label: "اللاعبون", icon: Crosshair },
  { id: "news", label: "الأخبار", icon: Newspaper },
];

function formatTournament(row: Database["public"]["Tables"]["tournaments"]["Row"]): Tournament {
  const date = new Intl.DateTimeFormat("ar-PS", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(row.starts_at));

  return {
    id: row.id,
    name: row.name,
    game: row.game,
    date,
    prize: `$${row.prize_amount.toLocaleString("en-US")}`,
    players: `${row.registered_count} / ${row.max_participants} ${row.category === "فرق" ? "فريق" : "لاعب"}`,
    registeredCount: row.registered_count,
    maxParticipants: row.max_participants,
    mode: row.mode,
    category: row.category,
    status: row.status,
    art: row.art,
    mark: row.mark,
  };
}

function formatTeam(
  row: Team,
): Team {
  return {
    id: row.id,
    name: row.name,
    game: row.game,
    points: row.points,
    slug: row.slug,
    tag: row.tag,
    city: row.city,
    accepting_members: row.accepting_members,
  };
}

function formatRelativeDate(value: string | null): string {
  if (!value) return "جديد";
  const days = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 86_400_000));
  if (days === 0) return "اليوم";
  if (days === 1) return "أمس";
  return `منذ ${days} أيام`;
}

function getErrorMessage(error: unknown): string {
  if (error && typeof error === "object" && "code" in error) {
    if (error.code === "terms_required" || ("message" in error && typeof error.message === "string" && error.message.includes("terms_required"))) {
      return "يجب الموافقة على الشروط وسياسة الخصوصية لإنشاء الحساب.";
    }
    if (error.code === "23505") {
      return "اسم المستخدم مستخدم بالفعل. اختر اسمًا آخر.";
    }
    if (error.code === "over_email_send_rate_limit") {
      return "تجاوز مشروع Supabase حد إرسال رسائل التأكيد مؤقتًا. انتظر تجدد الحد أو فعّل SMTP مخصّصًا من إعدادات Authentication في لوحة Supabase.";
    }
    if (error.code === "email_address_not_authorized") {
      return "خدمة البريد الافتراضية في Supabase تسمح بإرسال الرسائل لأعضاء فريق المشروع فقط. فعّل SMTP مخصّصًا من إعدادات Authentication لإرسال رسائل التأكيد للمستخدمين.";
    }
  }

  if (error && typeof error === "object" && "message" in error && typeof error.message === "string") {
    return error.message;
  }
  return "حدث خطأ غير متوقع. حاول مرة ثانية.";
}

function Logo({ onClick }: { onClick: () => void }) {
  return (
    <button className="brand" aria-label="GrandX — الرئيسية" onClick={onClick}>
      <span className="brand-symbol">G<span>X</span></span>
      <span className="brand-word">GRAND<span>X</span></span>
    </button>
  );
}

function TournamentCard({
  tournament,
  isRegistered,
  isSaved,
  onRegister,
  onSave,
}: {
  tournament: Tournament;
  isRegistered: boolean;
  isSaved: boolean;
  onRegister: (tournament: Tournament) => void;
  onSave: (tournament: Tournament) => void;
}) {
  return (
    <article className="tournament-card">
      <div className={`tournament-art ${tournament.art}`}>
        <div className="art-orbit orbit-one" />
        <div className="art-orbit orbit-two" />
        <span className="game-mark">{tournament.mark}</span>
        <span className={`status-pill ${tournament.status === "جارية الآن" ? "status-live" : ""}`}>
          {tournament.status === "جارية الآن" && <span className="live-dot" />}
          {tournament.status}
        </span>
        <button className={`icon-button art-save ${isSaved ? "art-save-active" : ""}`} aria-label={isSaved ? "إزالة البطولة من المحفوظات" : "حفظ البطولة"} aria-pressed={isSaved} onClick={() => onSave(tournament)}>
          <Heart size={16} fill={isSaved ? "currentColor" : "none"} />
        </button>
      </div>
      <div className="tournament-copy">
        <div className="tournament-title-row">
          <div>
            <span className="game-name">{tournament.game}</span>
            <h3><Link href={`/tournaments/${tournament.id}`}>{tournament.name}</Link></h3>
          </div>
          <span className="prize-value">{tournament.prize}</span>
        </div>
        <div className="tournament-meta">
          <span><CalendarDays size={14} />{tournament.date}</span>
          <span><UsersRound size={14} />{tournament.players}</span>
        </div>
        <div className="tournament-footer">
          <span className="mode-label">{tournament.mode} <i /> {tournament.category}</span>
          <button
            className={`small-cta ${isRegistered ? "small-cta-done" : ""}`}
            onClick={() => onRegister(tournament)}
            disabled={tournament.status !== "التسجيل مفتوح" || isRegistered}
          >
            {isRegistered ? <><Check size={14} /> تم إرسال الطلب</> : tournament.status !== "التسجيل مفتوح" ? tournament.status : "سجّل الآن"}
            {!isRegistered && tournament.status === "التسجيل مفتوح" && <ArrowUpLeft size={14} />}
          </button>
        </div>
      </div>
    </article>
  );
}

function TeamMark({ team, index }: { team: Team; index: number }) {
  return (
    <div className="team-row">
      <span className="rank-number">{String(index + 1).padStart(2, "0")}</span>
      <span className="team-mark team-red">{(team.tag || team.name.slice(0, 2)).toUpperCase()}</span>
      <span className="team-name-block"><strong><Link href={`/teams/${team.id}`}>{team.name}</Link></strong><small>{team.game}{team.city ? ` · ${team.city}` : ""}</small></span>
      <span className="team-points">{team.points.toLocaleString("en-US")}<small>نقطة</small></span>
    </div>
  );
}

export default function Home() {
  const router = useRouter();
  const [section, setSection] = useState<Section>("home");
  const [modal, setModal] = useState<Modal>(null);
  const [selectedTournament, setSelectedTournament] = useState<Tournament | null>(null);
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [userTeams, setUserTeams] = useState<Team[]>([]);
  const [players, setPlayers] = useState<PublicProfile[]>([]);
  const [articles, setArticles] = useState<Article[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [user, setUser] = useState<User | null>(null);
  const [registered, setRegistered] = useState<number[]>([]);
  const [saved, setSaved] = useState<number[]>([]);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("الكل");
  const [gameFilter, setGameFilter] = useState("all");
  const [sortByPrize, setSortByPrize] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toast, setToast] = useState("");
  const [backendError, setBackendError] = useState(() => (
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
      ? ""
      : "Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY."
  ));
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isSubmittingRef = useRef(false);

  useEffect(() => {
    let active = true;
    let unsubscribe: (() => void) | undefined;

    async function initializeSupabase() {
      const supabase = getSupabaseBrowserClient();
      const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
        setUser(session?.user ?? null);
        if (!session) {
          setRegistered([]);
          setSaved([]);
          setUserTeams([]);
          setNotifications([]);
        }
      });
      unsubscribe = () => subscription.unsubscribe();

      const [sessionResult, tournamentResult, teamResult, playersResult, articlesResult] = await Promise.all([
        supabase.auth.getSession(),
        supabase.from("tournaments").select("*").order("starts_at", { ascending: true }),
        supabase.from("teams").select("id,name,game,points,slug,tag,city,accepting_members").eq("status", "active").order("points", { ascending: false }).order("created_at", { ascending: true }),
        supabase.from("profiles").select("id,display_name,username,city,favorite_games,account_type,skill_level,avatar_url").eq("is_public", true).order("updated_at", { ascending: false }).limit(24),
        supabase.from("articles").select("id,title,slug,cover_image,category,body,published_at").eq("status", "published").order("published_at", { ascending: false }).limit(12),
      ]);
      if (sessionResult.error) throw sessionResult.error;
      if (tournamentResult.error) throw tournamentResult.error;
      if (teamResult.error) throw teamResult.error;
      if (playersResult.error) throw playersResult.error;
      if (articlesResult.error) throw articlesResult.error;
      if (active) {
        setUser(sessionResult.data.session?.user ?? null);
        setTournaments(tournamentResult.data.map(formatTournament));
        setTeams(teamResult.data.map(formatTeam));
        setPlayers(playersResult.data);
        setArticles(articlesResult.data);
        setBackendError("");
      }
    }

    void initializeSupabase().catch((error: unknown) => {
      if (active) setBackendError(getErrorMessage(error));
    });

    return () => {
      active = false;
      unsubscribe?.();
    };
  }, []);

  useEffect(() => {
    let active = true;
    if (!user) return;
    const currentUser = user;

    async function loadUserData() {
      const supabase = getSupabaseBrowserClient();
      const [registrationResult, savedResult, membershipResult, notificationResult] = await Promise.all([
        supabase.from("tournament_registrations").select("tournament_id"),
        supabase.from("saved_tournaments").select("tournament_id"),
        supabase.from("team_members").select("team_id").eq("user_id", currentUser.id).eq("role", "captain").eq("status", "active"),
        supabase.from("notifications").select("*").eq("user_id", currentUser.id).order("created_at", { ascending: false }).limit(8),
      ]);
      if (registrationResult.error) throw registrationResult.error;
      if (savedResult.error) throw savedResult.error;
      if (membershipResult.error) throw membershipResult.error;
      if (notificationResult.error) throw notificationResult.error;
      const memberTeamIds = membershipResult.data.map((membership) => membership.team_id);
      const memberTeamsResult = memberTeamIds.length
        ? await supabase.from("teams").select("id,name,game,points,slug,tag,city,accepting_members").in("id", memberTeamIds)
        : { data: [], error: null };
      if (memberTeamsResult.error) throw memberTeamsResult.error;
      if (active) {
        setRegistered(registrationResult.data.map((row) => row.tournament_id));
        setSaved(savedResult.data.map((row) => row.tournament_id));
        setUserTeams(memberTeamsResult.data.map(formatTeam));
        setNotifications(notificationResult.data);
      }
    }

    void loadUserData().catch((error: unknown) => {
      if (active) setBackendError(getErrorMessage(error));
    });

    return () => {
      active = false;
    };
  }, [user]);

  const visibleTournaments = useMemo(() => {
    const filtered = tournaments.filter((tournament) => {
      const matchesQuery = `${tournament.name} ${tournament.game}`.toLowerCase().includes(query.trim().toLowerCase());
      const matchesFilter = filter === "الكل" || tournament.category === filter;
      const matchesGame = gameFilter === "all" || tournament.game === gameFilter;
      return matchesQuery && matchesFilter && matchesGame;
    });
    return sortByPrize
      ? filtered.sort((a, b) => Number(b.prize.replace(/[^0-9]/g, "")) - Number(a.prize.replace(/[^0-9]/g, "")))
      : filtered;
  }, [filter, gameFilter, query, sortByPrize, tournaments]);

  function showToast(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(""), 3200);
  }

  function openRegistration(tournament: Tournament) {
    setSelectedTournament(tournament);
    setModal("register");
  }

  async function toggleSaved(tournament: Tournament) {
    if (!user) {
      setModal("login");
      showToast("سجّل دخولك لحفظ البطولات.");
      return;
    }

    const wasSaved = saved.includes(tournament.id);
    try {
      const supabase = getSupabaseBrowserClient();
      const result = wasSaved
        ? await supabase.from("saved_tournaments").delete().eq("tournament_id", tournament.id).eq("user_id", user.id)
        : await supabase.from("saved_tournaments").insert({ tournament_id: tournament.id, user_id: user.id });
      if (result.error) throw result.error;
      setSaved((current) => wasSaved ? current.filter((id) => id !== tournament.id) : [...current, tournament.id]);
      showToast(wasSaved ? "أزلنا البطولة من المحفوظات." : "حفظنا البطولة في قائمتك.");
    } catch (error) {
      showToast(getErrorMessage(error));
    }
  }

  async function submitForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmittingRef.current) return;
    isSubmittingRef.current = true;
    setFormError("");
    setIsSubmitting(true);

    try {
      const supabase = getSupabaseBrowserClient();
      const formData = new FormData(event.currentTarget);

      if (modal === "signup" || modal === "login") {
        const email = String(formData.get("email") ?? "");
        const password = String(formData.get("password") ?? "");
        if (modal === "signup") {
          const displayName = String(formData.get("displayName") ?? "").trim();
          const username = String(formData.get("username") ?? "").trim();
          const confirmPassword = String(formData.get("confirmPassword") ?? "");
          const marketingConsent = formData.has("marketingConsent");
          if (displayName.length < 2) throw new Error("يجب أن يتكون الاسم من حرفين على الأقل.");
          if (!/^[A-Za-z0-9_]{3,30}$/.test(username)) throw new Error("اسم المستخدم يجب أن يتكون من 3 إلى 30 حرفًا أو رقمًا أو شرطة سفلية.");
          if (password.length < 8 || !/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password)) {
            throw new Error("استخدم كلمة مرور من 8 أحرف على الأقل، تحتوي على حرف كبير وصغير ورقم.");
          }
          if (password !== confirmPassword) throw new Error("كلمتا المرور غير متطابقتين.");
          const { data, error } = await supabase.auth.signUp({
            email,
            password,
            options: {
              data: {
                display_name: displayName,
                username,
                city: String(formData.get("city") ?? ""),
                phone: String(formData.get("phone") ?? "").trim(),
                birth_date: String(formData.get("birthDate") ?? ""),
                account_type: String(formData.get("accountType") ?? "player"),
                terms_accepted: formData.has("termsAccepted"),
                marketing_consent: marketingConsent,
              },
              emailRedirectTo: `${window.location.origin}/onboarding`,
            },
          });
          if (error) throw error;
          setModal(null);
          if (data.session) {
            router.push("/onboarding");
          } else {
            showToast("تحقق من بريدك الإلكتروني لتأكيد الحساب، ثم أكمل إعداد ملفك.");
          }
        } else {
          const { data, error } = await supabase.auth.signInWithPassword({ email, password });
          if (error) throw error;
          const { data: role, error: roleError } = await supabase
            .from("user_roles")
            .select("role")
            .eq("user_id", data.user.id)
            .maybeSingle();
          if (roleError) throw roleError;
          let destination = "/dashboard";
          if (role) {
            destination = "/admin";
          } else {
            const { data: profile, error: profileError } = await supabase
              .from("profiles")
              .select("onboarding_completed")
              .eq("id", data.user.id)
              .maybeSingle();
            if (profileError) throw profileError;
            if (!profile?.onboarding_completed) destination = "/onboarding";
          }
          setModal(null);
          router.push(destination);
        }
        return;
      }

      if (modal === "register" && selectedTournament) {
        if (!user) {
          setModal("login");
          showToast("سجّل دخولك أولًا لإكمال التسجيل.");
          return;
        }
        const selectedTeamId = formData.get("teamId");
        if (selectedTournament.category === "فرق" && !selectedTeamId) {
          throw new Error("اختر فريقًا تقوده قبل إرسال طلب التسجيل.");
        }
        const { error } = await supabase.from("tournament_registrations").insert({
          tournament_id: selectedTournament.id,
          user_id: user.id,
          registration_type: selectedTournament.category === "فرق" ? "team" : "individual",
          team_id: selectedTournament.category === "فرق" && selectedTeamId ? Number(selectedTeamId) : null,
          agreement_accepted: formData.has("agreementAccepted"),
        });
        if (error) throw error;
        setRegistered((current) => [...new Set([...current, selectedTournament.id])]);
        setTournaments((current) => current.map((tournament) => {
          if (tournament.id !== selectedTournament.id) return tournament;
          const registeredCount = tournament.registeredCount + 1;
          return {
            ...tournament,
            registeredCount,
            players: `${registeredCount} / ${tournament.maxParticipants} ${tournament.category === "فرق" ? "فريق" : "لاعب"}`,
          };
        }));
        setModal(null);
        let emailWarning = "";
        try {
          const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
          if (sessionError) throw sessionError;
          const token = sessionData.session?.access_token;
          if (!token) throw new Error("تعذر التحقق من جلستك لإرسال البريد.");
          const response = await fetch("/api/notifications/email", {
            method: "POST",
            headers: {
              Authorization: `Bearer ${token}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({ action: "tournament_registration", tournamentId: selectedTournament.id }),
          });
          const result = await response.json() as { error?: string; skipped?: boolean };
          if (!response.ok) emailWarning = ` تعذر إرسال تأكيد البريد: ${result.error ?? "تحقق من إعدادات البريد."}`;
        } catch (emailError) {
          emailWarning = ` تعذر إرسال تأكيد البريد: ${getErrorMessage(emailError)}`;
        }
        showToast(`تم استلام طلبك لبطولة «${selectedTournament.name}»، وهو الآن قيد مراجعة المنظم.${emailWarning}`);
        return;
      }

      if (modal === "team") {
        if (!user) {
          setModal("login");
          showToast("سجّل دخولك أولًا لإنشاء فريق.");
          return;
        }
        const teamName = String(formData.get("teamName") ?? "").trim();
        const teamTag = String(formData.get("teamTag") ?? "").trim().toUpperCase();
        if (teamName.length < 2) throw new Error("يجب أن يتكون اسم الفريق من حرفين على الأقل.");
        if (teamTag.length > 8) throw new Error("اختصار الفريق يجب ألا يتجاوز 8 أحرف.");
        const { data, error } = await supabase.from("teams").insert({
          name: teamName,
          game: String(formData.get("game") ?? ""),
          tag: teamTag,
          description: String(formData.get("teamDescription") ?? "").trim(),
          city: String(formData.get("teamCity") ?? "").trim(),
          owner_id: user.id,
        }).select("id,name,game,points,slug,tag,city,accepting_members").single();
        if (error) throw error;
        setTeams((current) => [...current, formatTeam(data)].sort((a, b) => b.points - a.points));
        setModal(null);
        showToast("تم إنشاء فريقك وحفظه.");
      }
    } catch (error) {
      setFormError(getErrorMessage(error));
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  }

  async function signOut() {
    try {
      const { error } = await getSupabaseBrowserClient().auth.signOut();
      if (error) throw error;
      showToast("تم تسجيل خروجك.");
    } catch (error) {
      showToast(getErrorMessage(error));
    }
  }

  function changeSection(next: Section) {
    setSection(next);
    setMobileMenuOpen(false);
    setQuery("");
    setFilter("الكل");
    setGameFilter("all");
  }

  const sectionTitle: Record<Section, string> = {
    home: "الرئيسية",
    tournaments: "اكتشف البطولات",
    teams: "الفرق",
    players: "اكتشف اللاعبين",
    news: "الأخبار والمجتمع",
  };
  const unreadNotificationCount = notifications.filter((notification) => !notification.is_read).length;
  const featuredTournament = tournaments.find((tournament) => tournament.status === "التسجيل مفتوح") ?? tournaments[0];

  async function toggleNotifications() {
    const opening = !notificationOpen;
    setNotificationOpen(opening);
    if (!opening || !user) return;
    const unreadIds = notifications.filter((notification) => !notification.is_read).map((notification) => notification.id);
    if (!unreadIds.length) return;
    try {
      const { error } = await getSupabaseBrowserClient().rpc("mark_notifications_read", { p_notification_ids: unreadIds });
      if (error) throw error;
      setNotifications((current) => current.map((notification) => (
        unreadIds.includes(notification.id) ? { ...notification, is_read: true } : notification
      )));
    } catch (notificationError) {
      setBackendError(getErrorMessage(notificationError));
    }
  }

  return (
    <div className="site-shell" dir="rtl">
      <div className="announcement">
        <span className="announcement-dot" />
        <span>{backendError ? <strong role="alert">{backendError}</strong> : <>مجتمع الألعاب الفلسطيني <strong>في مكان واحد</strong></>}</span>
        <ArrowDownLeft size={14} />
      </div>

      <header className="site-header">
        <div className="header-inner">
          <div className="header-brand-wrap">
            <button className="mobile-menu-button" onClick={() => setMobileMenuOpen(!mobileMenuOpen)} aria-label="فتح القائمة">
              {mobileMenuOpen ? <X size={21} /> : <Menu size={21} />}
            </button>
            <Logo onClick={() => changeSection("home")} />
          </div>
          <nav className={`main-nav ${mobileMenuOpen ? "main-nav-open" : ""}`} aria-label="التنقل الرئيسي">
            {navItems.map(({ id, label }) => (
              <button key={id} onClick={() => changeSection(id)} className={`nav-link ${section === id ? "nav-link-active" : ""}`}>
                {label}
              </button>
            ))}
          </nav>
          <div className="header-actions">
            <button
              className={`icon-button notification-button ${notificationOpen ? "is-active" : ""}`}
              aria-label="الإشعارات"
              onClick={() => void toggleNotifications()}
            >
              <Bell size={18} />
              {unreadNotificationCount > 0 && <span className="notification-count">{unreadNotificationCount}</span>}
            </button>
            <span className="header-divider" />
            <button className="login-button" onClick={() => user ? void signOut() : setModal("login")}>{user ? "تسجيل الخروج" : "تسجيل الدخول"}</button>
            <button className="header-join" onClick={() => user ? router.push("/dashboard") : setModal("signup")}>{user ? "لوحة اللاعب" : "انضم إلى المجتمع"} <ArrowUpLeft size={15} /></button>
          </div>
          {notificationOpen && (
            <div className="notification-popover">
              <div className="popover-heading"><strong>الإشعارات</strong><span>{unreadNotificationCount} غير مقروء</span></div>
              {notifications.length ? notifications.slice(0, 5).map((notification) => (
                <div className={`notification-item ${notification.is_read ? "notification-read" : ""}`} key={notification.id}>
                  <span className={`notification-icon ${notification.type === "team" ? "notice-green" : ""}`}>
                    {notification.type === "tournament" ? <Trophy size={15} /> : notification.type === "team" ? <UsersRound size={15} /> : <Bell size={15} />}
                  </span>
                  <span><strong>{notification.title}</strong><small>{notification.body}</small><em>{formatRelativeDate(notification.created_at)}</em></span>
                </div>
              )) : <div className="notification-empty">لا توجد إشعارات جديدة.</div>}
              <button className="all-notifications" onClick={() => { setNotificationOpen(false); if (user) router.push("/dashboard#notifications"); else setModal("login"); }}>عرض إشعاراتي <ArrowLeft size={14} /></button>
            </div>
          )}
        </div>
      </header>

      <main className="page-wrap">
        <div className="breadcrumb"><span>جراند إكس</span><ChevronLeft size={13} /><strong>{sectionTitle[section]}</strong></div>

        {section === "home" && (
          <>
            <section className="hero-panel">
              <div className="hero-copy">
                <span className="eyebrow"><span className="eyebrow-spark"><Zap size={12} fill="currentColor" /></span> البيت الرقمي للألعاب في فلسطين</span>
                <h1>اللعب يجمعنا.<br /><span>والمجد ينتظر.</span></h1>
                <p>منصتك للبطولات، الفرق، واللاعبين. كل مجتمع الألعاب الفلسطيني — في مكان واحد.</p>
                <div className="hero-actions">
                  <button className="primary-button" onClick={() => setModal("signup")}>ابدأ رحلتك <ArrowUpLeft size={17} /></button>
                  <button className="text-button" onClick={() => changeSection("tournaments")}><span className="play-circle">▶</span> استكشف البطولات</button>
                </div>
                <div className="hero-social-proof">
                  <div className="avatar-stack"><span className="avatar avatar-one">س</span><span className="avatar avatar-two">م</span><span className="avatar avatar-three">ع</span><span className="avatar avatar-four">+</span></div>
                  <span><strong>كن من أوائل المنضمين</strong><small>أنشئ ملفك وابدأ رحلتك</small></span>
                </div>
              </div>
              <div className="hero-visual">
                <div className="hero-glow" />
                <div className="hero-grid-pattern" />
                <div className="hero-crosshair"><Crosshair size={202} strokeWidth={0.65} /></div>
                <span className="hero-tag tag-top">مجتمع الألعاب الفلسطيني</span>
                <span className="hero-tag tag-bottom">من فلسطين <i /> إلى العالم</span>
                <div className="hero-feature-card">
                  {featuredTournament ? (
                    <>
                      <div className="feature-card-top"><span className="feature-icon"><Trophy size={17} /></span><span className="live-label">بطولة على الساحة</span><span className="feature-more">•••</span></div>
                      <span className="feature-game">{featuredTournament.game} · {featuredTournament.mode}</span>
                      <strong>{featuredTournament.name}</strong>
                      <div className="feature-card-bottom"><span><small>قيمة الجائزة</small><b>{featuredTournament.prize}</b></span><span className="feature-entry">{featuredTournament.status === "التسجيل مفتوح" && <span className="live-dot" />}{featuredTournament.status}</span></div>
                    </>
                  ) : (
                    <>
                      <div className="feature-card-top"><span className="feature-icon"><Trophy size={17} /></span><span className="live-label">بطولات GrandX</span></div>
                      <span className="feature-game">فرصتك القادمة للمنافسة</span>
                      <strong>لا توجد بطولة منشورة بعد</strong>
                      <div className="feature-card-bottom"><span><small>تابع الإعلانات</small><b>قريبًا</b></span><button className="feature-entry feature-entry-button" onClick={() => changeSection("tournaments")}>استكشف البطولات <ArrowUpLeft size={13} /></button></div>
                    </>
                  )}
                </div>
                <div className="hero-number">01<span>—</span></div>
              </div>
            </section>

            <div className="pillar-strip">
              <div className="pillar-intro"><span className="mini-kicker">أكثر من مجرد لعبة</span><strong>مساحتك. ملعبك. مجتمعك.</strong></div>
              <div className="pillar"><span className="pillar-icon icon-orange"><Trophy size={16} /></span><span><strong>نافس</strong><small>بطولات وجوائز</small></span></div>
              <div className="pillar"><span className="pillar-icon icon-purple"><UsersRound size={16} /></span><span><strong>انتمِ</strong><small>فرق ومجتمع</small></span></div>
              <div className="pillar"><span className="pillar-icon icon-green"><Crosshair size={16} /></span><span><strong>تألّق</strong><small>هوية وإنجازات</small></span></div>
              <span className="pillar-stamp"><Shield size={15} /> MADE IN PALESTINE</span>
            </div>

            <section className="content-grid home-grid">
              <div className="main-column">
                <div className="section-heading">
                  <div><span className="section-kicker"><span className="live-dot" /> على الساحة</span><h2>بطولات قادمة</h2><p>فرصتك القادمة لتثبت نفسك. اختر ساحتك وابدأ.</p></div>
                  <button className="view-all" onClick={() => changeSection("tournaments")}>كل البطولات <ArrowLeft size={15} /></button>
                </div>
                {tournaments.length ? (
                  <div className="tournament-grid home-tournament-grid">
                    {tournaments.slice(0, 3).map((tournament) => (
                      <TournamentCard key={tournament.id} tournament={tournament} isRegistered={registered.includes(tournament.id)} isSaved={saved.includes(tournament.id)} onRegister={openRegistration} onSave={toggleSaved} />
                    ))}
                  </div>
                ) : (
                  <div className="empty-state"><Trophy size={24} /><strong>لا توجد بطولات معلنة حاليًا</strong><span>ستظهر هنا بعد اعتمادها ونشرها.</span><button onClick={() => changeSection("tournaments")}>استكشف البطولات</button></div>
                )}

                <div className="section-heading teams-heading">
                  <div><span className="section-kicker section-kicker-purple">من المجتمع</span><h2>الفرق المتصدرة</h2><p>الفرق المنشأة في جراند إكس.</p></div>
                  <button className="view-all" onClick={() => changeSection("teams")}>اكتشف الفرق <ArrowLeft size={15} /></button>
                </div>
                <section className="team-leaderboard">
                  <div className="leaderboard-head"><span>الترتيب</span><span>الفريق</span><span>النقاط</span></div>
                  {teams.slice(0, 3).map((team, index) => <TeamMark key={team.id} team={team} index={index} />)}
                  {teams.length === 0 && <p className="empty-team-state">لا توجد فرق بعد. أنشئ فريقك وابدأ.</p>}
                  <button className="leaderboard-link" onClick={() => changeSection("teams")}>شاهد ترتيب جميع الفرق <ArrowLeft size={14} /></button>
                </section>
              </div>

              <aside className="right-rail">
                <section className="community-card">
                  <div className="community-card-heading"><span className="online-indicator"><i /> المجتمع الآن</span><span className="tiny-dots">•••</span></div>
                  <div className="community-count community-coming-soon">قريبًا</div>
                  <p>مجتمع الألعاب في طور البناء</p>
                  <div className="community-progress"><span><i /><i /><i /><i /><i /></span><strong>الإطلاق الأول</strong></div>
                  <div className="chart-caption"><span>من فلسطين إلى العالم</span><span className="growth-label">قريبًا</span></div>
                  <div className="community-divider" />
                  <div className="live-activity"><span className="activity-pulse" /><span><strong>مكانك محفوظ</strong><small>كن من أوائل المنضمين</small></span><ArrowUpRight size={16} /></div>
                </section>

                <section className="games-card">
                  <div className="rail-heading"><div><span className="section-kicker">اختر ساحتك</span><h3>الألعاب الرائجة</h3></div><button className="icon-button" aria-label="كل البطولات" onClick={() => changeSection("tournaments")}><ArrowUpLeft size={16} /></button></div>
                  <button className="game-row" onClick={() => { setQuery(""); setFilter("الكل"); setGameFilter("Valorant"); setSection("tournaments"); }}><span className="game-thumb game-valorant">V</span><span><strong>Valorant</strong><small>استكشف البطولات</small></span><ChevronLeft size={16} /></button>
                  <button className="game-row" onClick={() => { setQuery(""); setFilter("الكل"); setGameFilter("Rocket League"); setSection("tournaments"); }}><span className="game-thumb game-rocket">RL</span><span><strong>Rocket League</strong><small>استكشف البطولات</small></span><ChevronLeft size={16} /></button>
                  <button className="game-row" onClick={() => { setQuery(""); setFilter("الكل"); setGameFilter("League of Legends"); setSection("tournaments"); }}><span className="game-thumb game-league">LoL</span><span><strong>League of Legends</strong><small>استكشف البطولات</small></span><ChevronLeft size={16} /></button>
                </section>

                <section className="join-card">
                  <span className="join-card-orbit" />
                  <span className="join-card-icon"><Sparkles size={17} /></span>
                  <span className="join-card-kicker">خطوتك الأولى</span>
                  <h3>مكانك محفوظ<br />في الساحة.</h3>
                  <p>أنشئ ملفك، اعثر على فريق، وابدأ المنافسة.</p>
                  <button onClick={() => setModal("signup")}>أنشئ ملفك مجانًا <ArrowUpLeft size={15} /></button>
                </section>
              </aside>
            </section>

            <section className="news-section">
              <div className="section-heading">
                <div><span className="section-kicker section-kicker-purple">من نبض المجتمع</span><h2>آخر الأخبار والقصص</h2></div>
                <button className="view-all" onClick={() => changeSection("news")}>كل الأخبار <ArrowLeft size={15} /></button>
              </div>
                {articles.length ? <div className="news-grid">
                  {articles.slice(0, 3).map((article, index) => (
                    <Link key={article.id} className="news-card" href={`/news/${encodeURIComponent(article.slug)}`}>
                      <span className={`news-art ${["story-community", "story-tournament", "story-creators"][index % 3]}`}>
                        {article.cover_image ? <Image src={article.cover_image} alt="" fill sizes="(max-width: 700px) 100vw, 33vw" unoptimized /> : <span className="news-art-mark"><Newspaper size={21} /></span>}
                        <span className="news-tag">{article.category}</span>
                      </span>
                      <span className="news-copy"><strong>{article.title}</strong><small>{formatRelativeDate(article.published_at)}<i /> محتوى GrandX</small></span>
                      <ArrowUpLeft className="news-arrow" size={17} />
                    </Link>
                  ))}
                </div> : <div className="empty-state"><Newspaper size={24} /><strong>لا توجد أخبار منشورة بعد</strong><span>ستظهر هنا الأخبار والمقالات بعد اعتمادها من فريق المحتوى.</span></div>}
            </section>

            <section className="partners-strip"><span>مجتمعنا يمتد عبر</span><div className="partner-word">الأندية</div><i /><div className="partner-word partner-university">الجامعات</div><i /><div className="partner-word partner-arab">صنّاع المحتوى</div><i /><div className="partner-word partner-telecom">اللاعبين</div><span className="partners-note">التعاونات المستقبلية <ArrowUpLeft size={13} /></span></section>
          </>
        )}

        {section === "tournaments" && (
          <section className="directory-page">
            <div className="directory-hero">
              <div><span className="eyebrow"><span className="eyebrow-spark"><Trophy size={12} /></span> حان وقت المنافسة</span><h1>كل بطولة،<br /><span>فرصة جديدة.</span></h1><p>اكتشف بطولات الألعاب في فلسطين. اختر لعبتك، سجّل، ونافس على المجد.</p></div>
              <div className="directory-metric"><span className="metric-icon"><Trophy size={21} /></span><strong>{tournaments.length}</strong><span>بطولات منشورة</span><i>تُحدّث مباشرة</i></div>
            </div>
            <div className="directory-toolbar">
              <label className="search-field"><Search size={17} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="ابحث عن بطولة أو لعبة..." /><kbd>⌘ K</kbd></label>
              <div className="filter-group">{["الكل", "فردي", "فرق"].map((item) => <button key={item} className={`filter-chip ${filter === item ? "filter-active" : ""}`} onClick={() => setFilter(item)}>{item}</button>)}</div>
              <label className="filter-select"><select aria-label="تصفية حسب اللعبة" value={gameFilter} onChange={(event) => setGameFilter(event.target.value)}><option value="all">كل الألعاب</option>{[...new Set(tournaments.map((tournament) => tournament.game))].map((game) => <option key={game} value={game}>{game}</option>)}</select><ChevronDown size={15} /></label>
            </div>
            <div className="section-heading directory-heading"><div><span className="section-kicker"><span className="live-dot" /> تقويم المنافسات</span><h2>البطولات المتاحة</h2><p>{visibleTournaments.length} بطولات متاحة</p></div><button className="sort-button" onClick={() => setSortByPrize(!sortByPrize)}><span>ترتيب حسب</span><strong>{sortByPrize ? "أعلى جائزة" : "الأقرب موعدًا"}</strong><ChevronDown size={14} /></button></div>
            {visibleTournaments.length ? <div className="tournament-grid directory-tournament-grid">{visibleTournaments.map((tournament) => <TournamentCard key={tournament.id} tournament={tournament} isRegistered={registered.includes(tournament.id)} isSaved={saved.includes(tournament.id)} onRegister={openRegistration} onSave={toggleSaved} />)}</div> : <div className="empty-state"><Search size={24} /><strong>{tournaments.length ? "ما لقينا بطولات بهذا الاسم" : "لا توجد بطولات منشورة بعد"}</strong><span>{tournaments.length ? "جرّب البحث بكلمة ثانية أو غيّر الفلتر." : "ستظهر البطولات هنا بعد إضافتها إلى قاعدة البيانات."}</span>{tournaments.length > 0 && <button onClick={() => { setQuery(""); setFilter("الكل"); setGameFilter("all"); }}>امسح البحث</button>}</div>}
            <div className="organizer-banner"><span className="organizer-icon"><Swords size={19} /></span><span><strong>هل تنظم بطولة؟</strong><small>تُضاف البطولات بعد مراجعتها من فريق GrandX.</small></span><span className="organizer-status">إدارة المنصة</span></div>
          </section>
        )}

        {section === "teams" && (
          <section className="directory-page">
            <div className="directory-hero teams-hero">
              <div><span className="eyebrow"><span className="eyebrow-spark"><UsersRound size={12} /></span> القوة في الفريق</span><h1>معًا نلعب.<br /><span>معًا نفوز.</span></h1><p>تعرّف على الفرق التي تصنع المشهد، أو أسّس فريقك وابدأ رحلتك.</p><div className="hero-actions"><button className="primary-button" onClick={() => setModal("team")}>أنشئ فريقك <ArrowUpLeft size={16} /></button><button className="text-button" onClick={() => router.push("/teams")}>اعثر على فريق <UsersRound size={15} /></button></div></div>
              <div className="directory-metric"><span className="metric-icon metric-purple"><UsersRound size={21} /></span><strong>{teams.length}</strong><span>فرق مسجلة</span><i>تُحدّث مباشرة</i></div>
            </div>
            <div className="section-heading directory-heading"><div><span className="section-kicker section-kicker-purple">من المجتمع</span><h2>الفرق المسجلة</h2><p>أنشئ فريقًا ليظهر في دليل المجتمع.</p></div><button className="sort-button"><span>اللعبة</span><strong>جميع الألعاب</strong><ChevronDown size={14} /></button></div>
            <section className="team-directory-list">{teams.length ? teams.map((team, index) => <TeamMark key={team.id} team={team} index={index} />) : <p className="empty-team-state">لا توجد فرق بعد. سجّل الدخول وأنشئ فريقك.</p>}</section>
          </section>
        )}

        {section === "players" && (
          <section className="directory-page">
            <div className="directory-hero players-hero">
              <div><span className="eyebrow"><span className="eyebrow-spark"><Crosshair size={12} /></span> كل لاعب له قصته</span><h1>موهبتك تستحق<br /><span>أن تُرى.</span></h1><p>اكتشف لاعبين جدد، شارك إنجازاتك، وابنِ هويتك في عالم الألعاب.</p><button className="primary-button" onClick={() => setModal("signup")}>أنشئ ملف اللاعب <ArrowUpLeft size={16} /></button></div>
              <div className="directory-metric"><span className="metric-icon metric-blue"><Crosshair size={21} /></span><strong>{players.length}</strong><span>ملفات عامة</span><i>من مجتمع GrandX</i></div>
            </div>
            <div className="section-heading directory-heading"><div><span className="section-kicker">ملفات عامة</span><h2>لاعبون يستحقون المتابعة</h2><p>{players.length} ملفًا اختار أصحابها الظهور للمجتمع.</p></div><Link className="view-all" href="/players">دليل اللاعبين <ArrowLeft size={15} /></Link></div>
            {players.length ? (
              <div className="player-grid">{players.slice(0, 8).map((player, index) => {
                const playerName = player.display_name || player.username;
                return (
                  <article className="player-card" key={player.id}>
                    <div className={`player-cover ${["player-orange", "player-purple", "player-blue", "player-green"][index % 4]}`}>
                      <span className="player-cover-number">0{index + 1}</span>
                      <span className="player-avatar">{player.avatar_url
                        ? <Image src={player.avatar_url} alt="" width={58} height={58} unoptimized />
                        : playerName.slice(0, 2).toUpperCase()}</span>
                    </div>
                    <div className="player-info">
                      <strong>{playerName}</strong>
                      <span>{player.favorite_games[0] ?? player.account_type}</span>
                      <small>⌖ {player.city || "فلسطين"}</small>
                      <Link href={`/players/${encodeURIComponent(player.username)}`}>عرض الملف <ArrowUpLeft size={14} /></Link>
                    </div>
                  </article>
                );
              })}</div>
            ) : <div className="empty-state"><Crosshair size={24} /><strong>لا توجد ملفات عامة بعد</strong><span>يمكن للأعضاء تفعيل ظهور ملفاتهم من لوحة اللاعب.</span></div>}
          </section>
        )}

        {section === "news" && (
          <section className="directory-page">
            <div className="directory-hero news-hero">
              <div><span className="eyebrow"><span className="eyebrow-spark"><Newspaper size={12} /></span> قصص من مجتمعنا</span><h1>نبض الساحة.<br /><span>صوت المجتمع.</span></h1><p>آخر أخبار البطولات، قصص اللاعبين، وكل جديد من عالم الألعاب في فلسطين.</p></div>
              <div className="directory-metric"><span className="metric-icon metric-purple"><Newspaper size={21} /></span><strong>محتوى مجتمعي</strong><span>أخبار وفعاليات الألعاب</span><i>تُنشر عند اعتمادها</i></div>
            </div>
            <div className="section-heading directory-heading"><div><span className="section-kicker section-kicker-purple">مختارة لك</span><h2>آخر الأخبار والقصص</h2><p>من قلب مجتمع الألعاب الفلسطيني.</p></div><button className="sort-button"><span>التصنيف</span><strong>كل القصص</strong><ChevronDown size={14} /></button></div>
            {articles.length ? <div className="news-grid news-directory-grid">{articles.map((article, index) => <Link key={article.id} className="news-card" href={`/news/${encodeURIComponent(article.slug)}`}><span className={`news-art ${["story-community", "story-tournament", "story-creators"][index % 3]}`}>{article.cover_image ? <Image src={article.cover_image} alt="" fill sizes="(max-width: 700px) 100vw, 33vw" unoptimized /> : <span className="news-art-mark"><Newspaper size={21} /></span>}<span className="news-tag">{article.category}</span></span><span className="news-copy"><strong>{article.title}</strong><small>{formatRelativeDate(article.published_at)}<i /> محتوى GrandX</small></span><ArrowUpLeft className="news-arrow" size={17} /></Link>)}</div> : <div className="empty-state"><Newspaper size={24} /><strong>لا توجد أخبار منشورة بعد</strong><span>تصفّح لاحقًا أو تابع حسابات GrandX.</span></div>}
          </section>
        )}

        <footer className="site-footer"><Logo onClick={() => changeSection("home")} /><span>البيت الرقمي لمجتمع الألعاب في فلسطين.</span><span className="footer-copy">© 2026 GRANDX · صنع بحماس في فلسطين <span>✳</span></span></footer>
      </main>

      {modal && (
        <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setModal(null); }}>
          <section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="modal-title">
            <button className="modal-close icon-button" onClick={() => setModal(null)} aria-label="إغلاق"><X size={19} /></button>
            <span className="modal-emblem">{modal === "register" ? <Trophy size={20} /> : modal === "team" ? <UsersRound size={20} /> : <Gamepad2 size={20} />}</span>
            <span className="modal-kicker">{modal === "register" ? "خطوة نحو المنافسة" : modal === "team" ? "ابدأوا كفريق" : "أهلاً بك في مجتمعنا"}</span>
            <h2 id="modal-title">{modal === "register" ? "سجّل في البطولة" : modal === "team" ? "أنشئ فريقك" : modal === "login" ? "مرحبًا بعودتك" : "مكانك في الساحة"}</h2>
            <p>{modal === "register" ? `أرسل طلبك للمشاركة في ${selectedTournament?.name}.` : modal === "team" ? "كوّن فريقك وابدأ المنافسة باسمكم." : modal === "login" ? "سجّل دخولك وارجع لمجتمعك." : "أنشئ ملفك واكتشف عالم الألعاب في فلسطين."}</p>
            <form className="modal-form" onSubmit={submitForm}>
              {modal === "team" && <label>اسم الفريق<input name="teamName" required minLength={2} maxLength={60} placeholder="مثال: القدس فالكونز" /></label>}
              {modal === "team" && <label>اختصار الفريق <small>(اختياري، حتى 8 أحرف)</small><input name="teamTag" maxLength={8} placeholder="GX" dir="ltr" /></label>}
              {modal === "team" && <label>اللعبة<select name="game" required defaultValue="Valorant">{gameOptions.map((game) => <option key={game} value={game}>{game}</option>)}</select></label>}
              {modal === "team" && <label>المدينة<input name="teamCity" maxLength={60} placeholder="مثال: القدس" /></label>}
              {modal === "team" && <label>نبذة عن الفريق<textarea name="teamDescription" maxLength={500} rows={3} placeholder="عرّف اللاعبين بفريقك..." /></label>}
              {modal === "signup" && <label>الاسم الكامل<input name="displayName" required minLength={2} maxLength={60} placeholder="كيف ينادونك؟" /></label>}
              {modal === "signup" && <label>اسم المستخدم<input name="username" required minLength={3} maxLength={30} pattern="[A-Za-z0-9_]{3,30}" title="استخدم الأحرف الإنجليزية والأرقام والشرطة السفلية فقط." placeholder="grandx_player" dir="ltr" /></label>}
              {(modal === "signup" || modal === "login") && <label>البريد الإلكتروني<input name="email" required type="email" placeholder="you@example.com" /></label>}
              {modal === "signup" && <label>المدينة<select name="city" required defaultValue=""><option value="" disabled>اختر مدينتك</option>{palestinianCities.map((city) => <option key={city} value={city}>{city}</option>)}</select></label>}
              {modal === "signup" && <label>نوع الحساب<select name="accountType" defaultValue="player">{accountTypeOptions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>}
              {modal === "signup" && <label>رقم الهاتف <small>(اختياري)</small><input name="phone" type="tel" autoComplete="tel" placeholder="+970 5X XXX XXXX" dir="ltr" /></label>}
              {modal === "signup" && <label>تاريخ الميلاد <small>(اختياري)</small><input name="birthDate" type="date" autoComplete="bday" /></label>}
              {(modal === "signup" || modal === "login") && <label>كلمة المرور<input name="password" required minLength={8} type="password" autoComplete={modal === "signup" ? "new-password" : "current-password"} placeholder="٨ أحرف على الأقل، مع حرف كبير ورقم" /></label>}
              {modal === "signup" && <label>تأكيد كلمة المرور<input name="confirmPassword" required minLength={8} type="password" autoComplete="new-password" placeholder="أعد كتابة كلمة المرور" /></label>}
              {modal === "signup" && <label className="checkbox-line"><input name="termsAccepted" required type="checkbox" /><span>أوافق على <Link href="/terms">الشروط والأحكام</Link> و<Link href="/privacy">سياسة الخصوصية</Link>.</span></label>}
              {modal === "signup" && <label className="checkbox-line"><input name="marketingConsent" type="checkbox" /> أرغب باستلام أخبار وعروض GrandX عبر البريد.</label>}
              {modal === "register" && selectedTournament?.category === "فرق" && (
                <label>الفريق الذي ستسجله
                  <select name="teamId" required defaultValue="">
                    <option value="" disabled>اختر فريقًا تقوده</option>
                    {userTeams.map((team) => <option key={team.id} value={team.id}>{team.name} · {team.game}</option>)}
                  </select>
                </label>
              )}
              {modal === "register" && <label className="checkbox-line"><input name="agreementAccepted" required type="checkbox" /> أوافق على قواعد البطولة وشروط المشاركة.</label>}
              {formError && <p className="form-error" role="alert">{formError}</p>}
              <button className="primary-button modal-submit" type="submit" disabled={isSubmitting}>{isSubmitting ? "جارٍ الحفظ..." : modal === "register" ? "تأكيد التسجيل" : modal === "team" ? "أنشئ الفريق" : modal === "login" ? "تسجيل الدخول" : "أنشئ حسابي"} <ArrowUpLeft size={16} /></button>
            </form>
            <span className="modal-demo-note"><Shield size={12} /> تُحفظ الحسابات والبطولات والفرق بأمان عبر Supabase.</span>
          </section>
        </div>
      )}

      {toast && <div className="toast-message" role="status"><CheckCircle2 size={18} />{toast}<button onClick={() => setToast("")} aria-label="إغلاق"><X size={14} /></button></div>}
    </div>
  );
}
