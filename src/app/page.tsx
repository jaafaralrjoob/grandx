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
  status: "التسجيل مفتوح" | "قريبًا" | "جارية الآن";
  art: string;
  mark: string;
};
type Modal = "signup" | "login" | "register" | "team" | null;
type Team = {
  id: number;
  name: string;
  game: string;
  points: string;
  mark: string;
  color: string;
};
const gameOptions = ["Valorant", "Rocket League", "League of Legends", "EA SPORTS FC 25"];

const navItems: { id: Section; label: string; icon: typeof Trophy }[] = [
  { id: "home", label: "الرئيسية", icon: Sparkles },
  { id: "tournaments", label: "البطولات", icon: Trophy },
  { id: "teams", label: "الفرق", icon: UsersRound },
  { id: "players", label: "اللاعبون", icon: Crosshair },
  { id: "news", label: "الأخبار", icon: Newspaper },
];

const stories = [
  {
    tag: "من المجتمع",
    title: "مشهد الألعاب التنافسية في فلسطين يكبر — وهذه مجرد البداية",
    time: "منذ ساعتين",
    art: "story-community",
  },
  {
    tag: "البطولات",
    title: "كل ما تحتاج معرفته عن كأس جراند إكس القادم",
    time: "منذ ٥ ساعات",
    art: "story-tournament",
  },
  {
    tag: "فرص",
    title: "نبحث عن المواهب: انضم إلى مجتمع صناع الألعاب",
    time: "أمس",
    art: "story-creators",
  },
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
  row: Pick<Database["public"]["Tables"]["teams"]["Row"], "id" | "name" | "game" | "points">,
): Team {
  return {
    id: row.id,
    name: row.name,
    game: row.game,
    points: row.points.toLocaleString("en-US"),
    mark: row.name.slice(0, 2).toUpperCase(),
    color: "team-red",
  };
}

function getErrorMessage(error: unknown): string {
  if (error && typeof error === "object" && "code" in error) {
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
            <h3>{tournament.name}</h3>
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
            disabled={tournament.status === "قريبًا" || isRegistered}
          >
            {isRegistered ? <><Check size={14} /> تم التسجيل</> : tournament.status === "قريبًا" ? "قريبًا" : "سجّل الآن"}
            {!isRegistered && tournament.status !== "قريبًا" && <ArrowUpLeft size={14} />}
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
      <span className={`team-mark ${team.color}`}>{team.mark}</span>
      <span className="team-name-block"><strong>{team.name}</strong><small>{team.game}</small></span>
      <span className="team-points">{team.points}<small>نقطة</small></span>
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
        }
      });
      unsubscribe = () => subscription.unsubscribe();

      const [sessionResult, tournamentResult, teamResult] = await Promise.all([
        supabase.auth.getSession(),
        supabase.from("tournaments").select("*").order("starts_at", { ascending: true }),
        supabase.from("teams").select("id,name,game,points").order("points", { ascending: false }).order("created_at", { ascending: true }),
      ]);
      if (sessionResult.error) throw sessionResult.error;
      if (tournamentResult.error) throw tournamentResult.error;
      if (teamResult.error) throw teamResult.error;
      if (active) {
        setUser(sessionResult.data.session?.user ?? null);
        setTournaments(tournamentResult.data.map(formatTournament));
        setTeams(teamResult.data.map(formatTeam));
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

    async function loadUserData() {
      const supabase = getSupabaseBrowserClient();
      const [registrationResult, savedResult] = await Promise.all([
        supabase.from("tournament_registrations").select("tournament_id"),
        supabase.from("saved_tournaments").select("tournament_id"),
      ]);
      if (registrationResult.error) throw registrationResult.error;
      if (savedResult.error) throw savedResult.error;
      if (active) {
        setRegistered(registrationResult.data.map((row) => row.tournament_id));
        setSaved(savedResult.data.map((row) => row.tournament_id));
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
          const displayName = String(formData.get("displayName") ?? "");
          const { data, error } = await supabase.auth.signUp({
            email,
            password,
            options: { data: { display_name: displayName } },
          });
          if (error) throw error;
          setModal(null);
          showToast(data.session ? "أهلًا بك في جراند إكس!" : "تحقق من بريدك الإلكتروني لتأكيد حسابك.");
        } else {
          const { error } = await supabase.auth.signInWithPassword({ email, password });
          if (error) throw error;
          setModal(null);
          router.push("/dashboard");
        }
        return;
      }

      if (modal === "register" && selectedTournament) {
        if (!user) {
          setModal("login");
          showToast("سجّل دخولك أولًا لإكمال التسجيل.");
          return;
        }
        const { error } = await supabase.from("tournament_registrations").insert({
          tournament_id: selectedTournament.id,
          user_id: user.id,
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
        showToast(`تم تسجيلك في «${selectedTournament.name}» بنجاح.${emailWarning}`);
        return;
      }

      if (modal === "team") {
        if (!user) {
          setModal("login");
          showToast("سجّل دخولك أولًا لإنشاء فريق.");
          return;
        }
        const { data, error } = await supabase.from("teams").insert({
          name: String(formData.get("teamName") ?? ""),
          game: String(formData.get("game") ?? ""),
          owner_id: user.id,
        }).select("id,name,game,points").single();
        if (error) throw error;
        setTeams((current) => [...current, formatTeam(data)].sort((a, b) => Number(b.points.replace(/,/g, "")) - Number(a.points.replace(/,/g, ""))));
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

  return (
    <div className="site-shell" dir="rtl">
      <div className="announcement">
        <span className="announcement-dot" />
        <span>{backendError ? <strong role="alert">{backendError}</strong> : <>الأخبار وملفات اللاعبين المعروضة هنا <strong>محتوى تجريبي</strong></>}</span>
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
              onClick={() => setNotificationOpen(!notificationOpen)}
            >
              <Bell size={18} />
              <span className="notification-count">2</span>
            </button>
            <span className="header-divider" />
            <button className="login-button" onClick={() => user ? void signOut() : setModal("login")}>{user ? "تسجيل الخروج" : "تسجيل الدخول"}</button>
            <button className="header-join" onClick={() => user ? router.push("/dashboard") : setModal("signup")}>{user ? "لوحة اللاعب" : "انضم إلى المجتمع"} <ArrowUpLeft size={15} /></button>
          </div>
          {notificationOpen && (
            <div className="notification-popover">
              <div className="popover-heading"><strong>الإشعارات</strong><span>٢ جديدة</span></div>
              <div className="notification-item"><span className="notification-icon"><Trophy size={15} /></span><span><strong>بطولة جديدة!</strong><small>التسجيل في كأس جراند إكس مفتوح الآن</small><em>منذ ١٠ دقائق</em></span></div>
              <div className="notification-item"><span className="notification-icon notice-green"><UsersRound size={15} /></span><span><strong>أهلًا بك في جراند إكس</strong><small>مجتمع الألعاب الفلسطيني بانتظارك</small><em>منذ ساعة</em></span></div>
              <button className="all-notifications" onClick={() => { setNotificationOpen(false); showToast("أنت على اطلاع بكل جديد."); }}>عرض كل الإشعارات <ArrowLeft size={14} /></button>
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
                  <span><strong>مجتمعنا يكبر</strong><small>انضم للاعبين من كل فلسطين</small></span>
                </div>
              </div>
              <div className="hero-visual">
                <div className="hero-glow" />
                <div className="hero-grid-pattern" />
                <div className="hero-crosshair"><Crosshair size={202} strokeWidth={0.65} /></div>
                <span className="hero-tag tag-top"><span className="live-dot" /> المنافسة تبدأ الآن</span>
                <span className="hero-tag tag-bottom">48° 01&apos; 12&quot; N <i /> فلسطين</span>
                <div className="hero-feature-card">
                  <div className="feature-card-top"><span className="feature-icon"><Trophy size={17} /></span><span className="live-label">بطولة مميزة</span><span className="feature-more">•••</span></div>
                  <span className="feature-game">VALORANT · 5V5</span>
                  <strong>كأس جراند إكس</strong>
                  <div className="feature-card-bottom"><span><small>الجائزة الكبرى</small><b>$1,000</b></span><span className="feature-entry"><span className="live-dot" /> التسجيل مفتوح</span></div>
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
                <div className="tournament-grid home-tournament-grid">
                  {tournaments.slice(0, 3).map((tournament) => (
                    <TournamentCard key={tournament.id} tournament={tournament} isRegistered={registered.includes(tournament.id)} isSaved={saved.includes(tournament.id)} onRegister={openRegistration} onSave={toggleSaved} />
                  ))}
                </div>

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
                  <div className="rail-heading"><div><span className="section-kicker">اختر ساحتك</span><h3>الألعاب الرائجة</h3></div><button className="icon-button" aria-label="كل الألعاب"><ArrowUpLeft size={16} /></button></div>
                  <button className="game-row" onClick={() => { setQuery(""); setFilter("الكل"); setGameFilter("Valorant"); setSection("tournaments"); }}><span className="game-thumb game-valorant">V</span><span><strong>Valorant</strong><small>بطولات قادمة</small></span><ChevronLeft size={16} /></button>
                  <button className="game-row" onClick={() => { setQuery(""); setFilter("الكل"); setGameFilter("Rocket League"); setSection("tournaments"); }}><span className="game-thumb game-rocket">RL</span><span><strong>Rocket League</strong><small>بطولات قادمة</small></span><ChevronLeft size={16} /></button>
                  <button className="game-row" onClick={() => { setQuery(""); setFilter("الكل"); setGameFilter("League of Legends"); setSection("tournaments"); }}><span className="game-thumb game-league">LoL</span><span><strong>League of Legends</strong><small>بطولات قادمة</small></span><ChevronLeft size={16} /></button>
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
              <div className="news-grid">
                {stories.map((story) => (
                  <button key={story.title} className="news-card" onClick={() => showToast("سيتم نشر هذه القصة قريبًا.")}>
                    <span className={`news-art ${story.art}`}><span className="news-art-mark"><Newspaper size={21} /></span><span className="news-tag">{story.tag}</span></span>
                    <span className="news-copy"><strong>{story.title}</strong><small>{story.time}<i /> قراءة ٣ دقائق</small></span>
                    <ArrowUpLeft className="news-arrow" size={17} />
                  </button>
                ))}
              </div>
            </section>

            <section className="partners-strip"><span>شركاء المنظومة</span><div className="partner-word">اتصالات</div><i /><div className="partner-word partner-university">جامعات</div><i /><div className="partner-word partner-arab">تقنية</div><i /><div className="partner-word partner-telecom">إعلام</div><span className="partners-note">الشراكات تفتح قريبًا <ArrowUpLeft size={13} /></span></section>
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
            <div className="organizer-banner"><span className="organizer-icon"><Swords size={19} /></span><span><strong>هل تنظم بطولة؟</strong><small>خلّ مجتمع جراند إكس ينافس فيها.</small></span><button onClick={() => showToast("قريبًا: أدوات تنظيم البطولات.")}>قدّم بطولتك <ArrowUpLeft size={15} /></button></div>
          </section>
        )}

        {section === "teams" && (
          <section className="directory-page">
            <div className="directory-hero teams-hero">
              <div><span className="eyebrow"><span className="eyebrow-spark"><UsersRound size={12} /></span> القوة في الفريق</span><h1>معًا نلعب.<br /><span>معًا نفوز.</span></h1><p>تعرّف على الفرق التي تصنع المشهد، أو أسّس فريقك وابدأ رحلتك.</p><div className="hero-actions"><button className="primary-button" onClick={() => setModal("team")}>أنشئ فريقك <ArrowUpLeft size={16} /></button><button className="text-button" onClick={() => showToast("قريبًا: طلبات الانضمام للفرق.")}>اعثر على فريق <UsersRound size={15} /></button></div></div>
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
              <div className="directory-metric"><span className="metric-icon metric-blue"><Crosshair size={21} /></span><strong>قريبًا</strong><span>مجتمع اللاعبين</span><i>كن من أوائل المنضمين</i></div>
            </div>
            <div className="section-heading directory-heading"><div><span className="section-kicker">ملفات تجريبية</span><h2>لاعبون يستحقون المتابعة</h2><p>ملفات توضيحية — ستظهر المواهب بعد انضمامها.</p></div><button className="sort-button"><span>اللعبة</span><strong>جميع الألعاب</strong><ChevronDown size={14} /></button></div>
            <div className="player-grid">{[{ name: "Shadow", game: "Valorant · Duelist", city: "رام الله", initials: "SH", color: "player-orange" }, { name: "Luna", game: "League of Legends · Mid", city: "نابلس", initials: "LU", color: "player-purple" }, { name: "FrostByte", game: "Rocket League · Striker", city: "غزة", initials: "FB", color: "player-blue" }, { name: "Raven", game: "Valorant · Sentinel", city: "بيت لحم", initials: "RV", color: "player-green" }].map((player, index) => <article className="player-card" key={player.name}><div className={`player-cover ${player.color}`}><span className="player-cover-number">0{index + 1}</span><span className="player-avatar">{player.initials}</span><span className="player-online"><i /> متصل</span></div><div className="player-info"><strong>{player.name}</strong><span>{player.game}</span><small>⌖ {player.city}</small><button onClick={() => showToast(`قريبًا: عرض ملف ${player.name}.`)}>عرض الملف <ArrowUpLeft size={14} /></button></div></article>)}</div>
          </section>
        )}

        {section === "news" && (
          <section className="directory-page">
            <div className="directory-hero news-hero">
              <div><span className="eyebrow"><span className="eyebrow-spark"><Newspaper size={12} /></span> قصص من مجتمعنا</span><h1>نبض الساحة.<br /><span>صوت المجتمع.</span></h1><p>آخر أخبار البطولات، قصص اللاعبين، وكل جديد من عالم الألعاب في فلسطين.</p></div>
              <div className="directory-metric"><span className="metric-icon metric-purple"><Newspaper size={21} /></span><strong>كل يوم</strong><span>قصة جديدة من مجتمعنا</span><i>أخبار · مقابلات · فرص</i></div>
            </div>
            <div className="section-heading directory-heading"><div><span className="section-kicker section-kicker-purple">مختارة لك</span><h2>آخر الأخبار والقصص</h2><p>من قلب مجتمع الألعاب الفلسطيني.</p></div><button className="sort-button"><span>التصنيف</span><strong>كل القصص</strong><ChevronDown size={14} /></button></div>
            <div className="news-grid news-directory-grid">{stories.map((story) => <button key={story.title} className="news-card" onClick={() => showToast("سيتم نشر هذه القصة قريبًا.")}><span className={`news-art ${story.art}`}><span className="news-art-mark"><Newspaper size={21} /></span><span className="news-tag">{story.tag}</span></span><span className="news-copy"><strong>{story.title}</strong><small>{story.time}<i /> قراءة ٣ دقائق</small></span><ArrowUpLeft className="news-arrow" size={17} /></button>)}</div>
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
              {modal === "team" && <label>اسم الفريق<input name="teamName" required placeholder="مثال: القدس فالكونز" /></label>}
              {modal === "team" && <label>اللعبة<select name="game" required defaultValue="Valorant">{gameOptions.map((game) => <option key={game} value={game}>{game}</option>)}</select></label>}
              {modal === "signup" && <label>الاسم<input name="displayName" required placeholder="كيف ينادونك؟" /></label>}
              {(modal === "signup" || modal === "login") && <label>البريد الإلكتروني<input name="email" required type="email" placeholder="you@example.com" /></label>}
              {(modal === "signup" || modal === "login") && <label>كلمة المرور<input name="password" required minLength={8} type="password" placeholder="٨ أحرف على الأقل" /></label>}
              {modal === "register" && <label className="checkbox-line"><input required type="checkbox" /> أوافق على قواعد البطولة وشروط المشاركة.</label>}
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
