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
import { type FormEvent, useMemo, useState } from "react";

type Section = "home" | "tournaments" | "teams" | "players" | "news";
type Tournament = {
  id: number;
  name: string;
  game: string;
  date: string;
  prize: string;
  players: string;
  mode: string;
  category: "فردي" | "فرق";
  status: "التسجيل مفتوح" | "قريبًا" | "جارية الآن";
  art: string;
  mark: string;
};
type Modal = "signup" | "login" | "register" | "team" | null;

const tournaments: Tournament[] = [
  {
    id: 1,
    name: "كأس جراند إكس",
    game: "Valorant",
    date: "٢٠ ديسمبر، ٧:٠٠ م",
    prize: "$1,000",
    players: "24 / 32 فريق",
    mode: "أونلاين",
    category: "فرق",
    status: "التسجيل مفتوح",
    art: "valorant",
    mark: "V",
  },
  {
    id: 2,
    name: "ليالي روكيت ليغ",
    game: "Rocket League",
    date: "٢٣ ديسمبر، ٨:٣٠ م",
    prize: "$350",
    players: "38 / 64 لاعب",
    mode: "أونلاين",
    category: "فردي",
    status: "التسجيل مفتوح",
    art: "rocket",
    mark: "RL",
  },
  {
    id: 3,
    name: "ساحة الأبطال",
    game: "League of Legends",
    date: "٢٨ ديسمبر، ٦:٠٠ م",
    prize: "$750",
    players: "12 / 16 فريق",
    mode: "أونلاين",
    category: "فرق",
    status: "قريبًا",
    art: "league",
    mark: "LoL",
  },
  {
    id: 4,
    name: "FC 25: تحدي فلسطين",
    game: "EA SPORTS FC 25",
    date: "٣ يناير ٢٠٢٧، ٥:٠٠ م",
    prize: "$200",
    players: "18 / 32 لاعب",
    mode: "رام الله",
    category: "فردي",
    status: "التسجيل مفتوح",
    art: "fc",
    mark: "FC",
  },
];

const navItems: { id: Section; label: string; icon: typeof Trophy }[] = [
  { id: "home", label: "الرئيسية", icon: Sparkles },
  { id: "tournaments", label: "البطولات", icon: Trophy },
  { id: "teams", label: "الفرق", icon: UsersRound },
  { id: "players", label: "اللاعبون", icon: Crosshair },
  { id: "news", label: "الأخبار", icon: Newspaper },
];

const teams = [
  { name: "Falcons", game: "Valorant", points: "2,840", mark: "F", color: "team-red" },
  { name: "Jericho Wolves", game: "Rocket League", points: "2,615", mark: "JW", color: "team-blue" },
  { name: "Nablus Knights", game: "League of Legends", points: "2,390", mark: "NK", color: "team-gold" },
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

function TeamMark({ team, index }: { team: (typeof teams)[number]; index: number }) {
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
  const [section, setSection] = useState<Section>("home");
  const [modal, setModal] = useState<Modal>(null);
  const [selectedTournament, setSelectedTournament] = useState<Tournament | null>(null);
  const [registered, setRegistered] = useState<number[]>([]);
  const [saved, setSaved] = useState<number[]>([]);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("الكل");
  const [gameFilter, setGameFilter] = useState("all");
  const [sortByPrize, setSortByPrize] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toast, setToast] = useState("");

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
  }, [filter, gameFilter, query, sortByPrize]);

  function showToast(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(""), 3200);
  }

  function openRegistration(tournament: Tournament) {
    setSelectedTournament(tournament);
    setModal("register");
  }

  function toggleSaved(tournament: Tournament) {
    const wasSaved = saved.includes(tournament.id);
    setSaved((current) => wasSaved ? current.filter((id) => id !== tournament.id) : [...current, tournament.id]);
    showToast(wasSaved ? "أزلنا البطولة من المحفوظات." : "حفظنا البطولة في قائمتك.");
  }

  function submitForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (modal === "register" && selectedTournament) {
      setRegistered((current) => [...new Set([...current, selectedTournament.id])]);
      setModal(null);
      showToast(`تم إرسال طلبك إلى «${selectedTournament.name}» بنجاح.`);
      return;
    }
    const message = modal === "team"
      ? "تم حفظ فريقك التجريبي. اربط قاعدة بيانات لتفعيل إنشاء الفرق."
      : modal === "login"
        ? "واجهة الدخول جاهزة — أضف مزود المصادقة لتفعيل الحسابات."
        : "أهلًا بك في جراند إكس! اربط مزود المصادقة لتفعيل الحساب.";
    setModal(null);
    showToast(message);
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
        <span>معاينة تجريبية — <strong>بيانات البطولات والملفات للتوضيح فقط</strong></span>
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
            <button className="login-button" onClick={() => setModal("login")}>تسجيل الدخول</button>
            <button className="header-join" onClick={() => setModal("signup")}>انضم إلى المجتمع <ArrowUpLeft size={15} /></button>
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
                  <div><span className="section-kicker section-kicker-purple">معاينة تجريبية</span><h2>الفرق المتصدرة</h2><p>الترتيب الفعلي يظهر بعد انطلاق البطولات.</p></div>
                  <button className="view-all" onClick={() => changeSection("teams")}>اكتشف الفرق <ArrowLeft size={15} /></button>
                </div>
                <section className="team-leaderboard">
                  <div className="leaderboard-head"><span>الترتيب</span><span>الفريق</span><span>النقاط</span></div>
                  {teams.map((team, index) => <TeamMark key={team.name} team={team} index={index} />)}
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
              <div className="directory-metric"><span className="metric-icon"><Trophy size={21} /></span><strong>قريبًا</strong><span>بطولات قادمة</span><i>تابع الإطلاق الأول</i></div>
            </div>
            <div className="directory-toolbar">
              <label className="search-field"><Search size={17} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="ابحث عن بطولة أو لعبة..." /><kbd>⌘ K</kbd></label>
              <div className="filter-group">{["الكل", "فردي", "فرق"].map((item) => <button key={item} className={`filter-chip ${filter === item ? "filter-active" : ""}`} onClick={() => setFilter(item)}>{item}</button>)}</div>
              <label className="filter-select"><select aria-label="تصفية حسب اللعبة" value={gameFilter} onChange={(event) => setGameFilter(event.target.value)}><option value="all">كل الألعاب</option>{[...new Set(tournaments.map((tournament) => tournament.game))].map((game) => <option key={game} value={game}>{game}</option>)}</select><ChevronDown size={15} /></label>
            </div>
            <div className="section-heading directory-heading"><div><span className="section-kicker"><span className="live-dot" /> تقويم المنافسات</span><h2>البطولات المتاحة</h2><p>{visibleTournaments.length} بطولات في المعاينة التجريبية</p></div><button className="sort-button" onClick={() => setSortByPrize(!sortByPrize)}><span>ترتيب حسب</span><strong>{sortByPrize ? "أعلى جائزة" : "الأقرب موعدًا"}</strong><ChevronDown size={14} /></button></div>
            {visibleTournaments.length ? <div className="tournament-grid directory-tournament-grid">{visibleTournaments.map((tournament) => <TournamentCard key={tournament.id} tournament={tournament} isRegistered={registered.includes(tournament.id)} isSaved={saved.includes(tournament.id)} onRegister={openRegistration} onSave={toggleSaved} />)}</div> : <div className="empty-state"><Search size={24} /><strong>ما لقينا بطولات بهذا الاسم</strong><span>جرّب البحث بكلمة ثانية أو غيّر الفلتر.</span><button onClick={() => { setQuery(""); setFilter("الكل"); setGameFilter("all"); }}>امسح البحث</button></div>}
            <div className="organizer-banner"><span className="organizer-icon"><Swords size={19} /></span><span><strong>هل تنظم بطولة؟</strong><small>خلّ مجتمع جراند إكس ينافس فيها.</small></span><button onClick={() => showToast("قريبًا: أدوات تنظيم البطولات.")}>قدّم بطولتك <ArrowUpLeft size={15} /></button></div>
          </section>
        )}

        {section === "teams" && (
          <section className="directory-page">
            <div className="directory-hero teams-hero">
              <div><span className="eyebrow"><span className="eyebrow-spark"><UsersRound size={12} /></span> القوة في الفريق</span><h1>معًا نلعب.<br /><span>معًا نفوز.</span></h1><p>تعرّف على الفرق التي تصنع المشهد، أو أسّس فريقك وابدأ رحلتك.</p><div className="hero-actions"><button className="primary-button" onClick={() => setModal("team")}>أنشئ فريقك <ArrowUpLeft size={16} /></button><button className="text-button" onClick={() => showToast("قريبًا: طلبات الانضمام للفرق.")}>اعثر على فريق <UsersRound size={15} /></button></div></div>
              <div className="directory-metric"><span className="metric-icon metric-purple"><UsersRound size={21} /></span><strong>قريبًا</strong><span>مجتمع الفرق</span><i>انضم عند الإطلاق</i></div>
            </div>
            <div className="section-heading directory-heading"><div><span className="section-kicker section-kicker-purple">معاينة تجريبية</span><h2>الفرق المتصدرة</h2><p>الترتيب الفعلي يظهر بعد بدء البطولات.</p></div><button className="sort-button"><span>اللعبة</span><strong>جميع الألعاب</strong><ChevronDown size={14} /></button></div>
            <section className="team-directory-list">{teams.concat([{ name: "Gaza Ghosts", game: "EA SPORTS FC 25", points: "2,145", mark: "GG", color: "team-green" }, { name: "Ramallah Rebels", game: "Valorant", points: "1,980", mark: "RR", color: "team-violet" }]).map((team, index) => <TeamMark key={team.name} team={team} index={index} />)}</section>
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
              {modal === "team" ? <label>اسم الفريق<input required placeholder="مثال: القدس فالكونز" /></label> : <label>{modal === "login" ? "البريد الإلكتروني" : "الاسم"}<input required type={modal === "login" ? "email" : "text"} placeholder={modal === "login" ? "you@example.com" : "كيف ينادونك؟"} /></label>}
              {modal !== "team" && <label>{modal === "login" ? "كلمة المرور" : "البريد الإلكتروني"}<input required type={modal === "login" ? "password" : "email"} placeholder={modal === "login" ? "••••••••" : "you@example.com"} /></label>}
              {modal === "register" && <label className="checkbox-line"><input required type="checkbox" /> أوافق على قواعد البطولة وشروط المشاركة.</label>}
              <button className="primary-button modal-submit" type="submit">{modal === "register" ? "تأكيد التسجيل" : modal === "team" ? "أنشئ الفريق" : modal === "login" ? "تسجيل الدخول" : "أنشئ حسابي"} <ArrowUpLeft size={16} /></button>
            </form>
            <span className="modal-demo-note"><Shield size={12} /> نموذج تجريبي — يلزم ربط خدمة الحسابات لتفعيل البيانات.</span>
          </section>
        </div>
      )}

      {toast && <div className="toast-message" role="status"><CheckCircle2 size={18} />{toast}<button onClick={() => setToast("")} aria-label="إغلاق"><X size={14} /></button></div>}
    </div>
  );
}
