"use client";

import {
  ArrowUpLeft,
  Bell,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  CircleAlert,
  Download,
  LayoutDashboard,
  LoaderCircle,
  LogOut,
  Mail,
  Plus,
  Shield,
  Trophy,
  UsersRound,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import type { User } from "@supabase/supabase-js";
import { useRouter } from "next/navigation";
import type { Database, Json } from "@/lib/database.types";
import { getSupabaseBrowserClient } from "@/lib/supabase";

type Tournament = Database["public"]["Tables"]["tournaments"]["Row"];
type Registration = Database["public"]["Tables"]["tournament_registrations"]["Row"];
type AuditLog = Database["public"]["Tables"]["audit_logs"]["Row"];
type Role = Database["public"]["Tables"]["user_roles"]["Row"]["role"];
type ReviewStatus = "approved" | "rejected" | "waitlisted";
type Article = Database["public"]["Tables"]["articles"]["Row"];
type UserReport = Database["public"]["Tables"]["user_reports"]["Row"];
type Participant = Database["public"]["Tables"]["tournament_participants"]["Row"];
type RankedStat = { name: string; count: number };
type AdminAnalytics = { newUsers30d: number; popularGames: RankedStat[]; topCities: RankedStat[] };

const tournamentStatuses: Tournament["status"][] = ["التسجيل مفتوح", "قريبًا", "جارية الآن"];
const adminSections = [
  { id: "overview", label: "لوحة التحكم", icon: LayoutDashboard },
  { id: "tournaments", label: "البطولات", icon: Trophy },
  { id: "registrations", label: "التسجيلات", icon: UsersRound },
  { id: "results", label: "النتائج والتحديثات", icon: CheckCircle2 },
  { id: "content", label: "الأخبار والمقالات", icon: Plus },
  { id: "reports", label: "البلاغات", icon: Shield },
  { id: "announcements", label: "البريد والإعلانات", icon: Mail },
  { id: "activity", label: "سجل النشاط", icon: Bell },
];

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "تعذر إكمال العملية. حاول مرة أخرى.";
}

function formatAdminDate(value: string): string {
  return new Intl.DateTimeFormat("ar-PS", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

function readRankedStats(value: Json | undefined): RankedStat[] {
  if (!Array.isArray(value)) throw new Error("تعذر قراءة إحصائيات المنصة.");
  return value.map((item) => {
    if (!item || Array.isArray(item) || typeof item !== "object" || typeof item.name !== "string" || typeof item.count !== "number") {
      throw new Error("وصلت بيانات إحصائية غير صالحة.");
    }
    return { name: item.name, count: item.count };
  });
}

function readAdminAnalytics(value: Json | null): AdminAnalytics {
  if (!value || Array.isArray(value) || typeof value !== "object" || typeof value.new_users_30d !== "number") {
    throw new Error("تعذر تحميل تحليلات المنصة.");
  }
  return {
    newUsers30d: value.new_users_30d,
    popularGames: readRankedStats(value.popular_games),
    topCities: readRankedStats(value.top_cities),
  };
}

export default function AdminDashboard() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<Role | null>(null);
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [registrations, setRegistrations] = useState<Registration[]>([]);
  const [articles, setArticles] = useState<Article[]>([]);
  const [reports, setReports] = useState<UserReport[]>([]);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [selectedTournamentId, setSelectedTournamentId] = useState("");
  const [activity, setActivity] = useState<AuditLog[]>([]);
  const [analytics, setAnalytics] = useState<AdminAnalytics>({ newUsers30d: 0, popularGames: [], topCities: [] });
  const [metrics, setMetrics] = useState({ users: 0, teams: 0, tournaments: 0, registrations: 0 });
  const [loading, setLoading] = useState(true);
  const [savingTournament, setSavingTournament] = useState(false);
  const [reviewingRegistrationId, setReviewingRegistrationId] = useState<number | null>(null);
  const [savingArticle, setSavingArticle] = useState(false);
  const [savingResult, setSavingResult] = useState(false);
  const [savingUpdate, setSavingUpdate] = useState(false);
  const [updatingReportId, setUpdatingReportId] = useState<number | null>(null);
  const [sendingBroadcast, setSendingBroadcast] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [activeAdminSection, setActiveAdminSection] = useState("overview");

  useEffect(() => {
    let active = true;

    async function loadAdminDashboard() {
      try {
        const supabase = getSupabaseBrowserClient();
        const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
        if (sessionError) throw sessionError;
        const currentUser = sessionData.session?.user ?? null;
        if (!active) return;
        setUser(currentUser);
        if (!currentUser) return;

        const { data: roleData, error: roleError } = await supabase
          .from("user_roles")
          .select("role")
          .eq("user_id", currentUser.id)
          .maybeSingle();
        if (roleError) throw roleError;
        if (!roleData || !["admin", "super_admin"].includes(roleData.role)) return;
        if (active) setRole(roleData.role);

        const [
          userCount,
          teamCount,
          tournamentCount,
          registrationCount,
          tournamentResult,
          registrationResult,
          articleResult,
          reportResult,
          analyticsResult,
          activityResult,
        ] = await Promise.all([
          supabase.from("profiles").select("id", { count: "exact", head: true }),
          supabase.from("teams").select("id", { count: "exact", head: true }),
          supabase.from("tournaments").select("id", { count: "exact", head: true }),
          supabase.from("tournament_registrations").select("id", { count: "exact", head: true }),
          supabase.from("tournaments").select("*").order("starts_at", { ascending: true }),
          supabase.from("tournament_registrations").select("*").order("created_at", { ascending: false }).limit(8),
          supabase.from("articles").select("*").order("created_at", { ascending: false }).limit(8),
          supabase.from("user_reports").select("*").order("created_at", { ascending: false }).limit(8),
          supabase.rpc("get_admin_analytics"),
          supabase.from("audit_logs").select("*").order("created_at", { ascending: false }).limit(8),
        ]);
        for (const result of [userCount, teamCount, tournamentCount, registrationCount, tournamentResult, registrationResult, articleResult, reportResult, analyticsResult, activityResult]) {
          if (result.error) throw result.error;
        }
        if (!tournamentResult.data || !registrationResult.data || !articleResult.data || !reportResult.data || !activityResult.data) {
          throw new Error("تعذر تحميل بيانات لوحة الإدارة كاملة.");
        }
        if (!active) return;
        setMetrics({
          users: userCount.count ?? 0,
          teams: teamCount.count ?? 0,
          tournaments: tournamentCount.count ?? 0,
          registrations: registrationCount.count ?? 0,
        });
        setTournaments(tournamentResult.data);
        setRegistrations(registrationResult.data);
        setArticles(articleResult.data);
        setReports(reportResult.data);
        setAnalytics(readAdminAnalytics(analyticsResult.data));
        setSelectedTournamentId(tournamentResult.data[0]?.id.toString() ?? "");
        setActivity(activityResult.data);
      } catch (loadError) {
        if (active) setError(getErrorMessage(loadError));
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadAdminDashboard();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    async function loadParticipants() {
      if (!role || !selectedTournamentId) {
        return;
      }
      const { data, error: participantError } = await getSupabaseBrowserClient()
        .from("tournament_participants")
        .select("*")
        .eq("tournament_id", Number(selectedTournamentId))
        .eq("status", "active")
        .order("seed_number");
      if (participantError) {
        if (active) setError(getErrorMessage(participantError));
        return;
      }
      if (active) setParticipants(data);
    }
    void loadParticipants();
    return () => { active = false; };
  }, [role, selectedTournamentId]);

  useEffect(() => {
    if (loading || !role) return;
    const observer = new IntersectionObserver((entries) => {
      const currentSection = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (currentSection) setActiveAdminSection(currentSection.target.id);
    }, { rootMargin: "-15% 0px -70% 0px", threshold: 0.1 });

    for (const section of adminSections) {
      const element = document.getElementById(section.id);
      if (element) observer.observe(element);
    }

    return () => observer.disconnect();
  }, [loading, role]);

  const visibleTournaments = useMemo(() => {
    const term = search.trim().toLocaleLowerCase();
    return tournaments.filter((tournament) => (
      (!term || `${tournament.name} ${tournament.game}`.toLocaleLowerCase().includes(term))
      && (statusFilter === "all" || tournament.status === statusFilter)
    ));
  }, [search, statusFilter, tournaments]);
  const tournamentNames = useMemo(
    () => new Map(tournaments.map((tournament) => [tournament.id, tournament.name])),
    [tournaments],
  );
  const liveTournaments = tournaments.filter((tournament) => tournament.status === "جارية الآن").length;

  async function createTournament(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setSavingTournament(true);
    setError("");
    setMessage("");
    const formData = new FormData(form);
    const startsAt = String(formData.get("starts_at") ?? "");
    const prizeAmount = Number(formData.get("prize_amount"));
    const maxParticipants = Number(formData.get("max_participants"));
    try {
      if (!startsAt || !Number.isFinite(new Date(startsAt).getTime())) throw new Error("اختر موعدًا صحيحًا للبطولة.");
      if (!Number.isInteger(prizeAmount) || prizeAmount < 0) throw new Error("قيمة الجائزة يجب أن تكون رقمًا صحيحًا غير سالب.");
      if (!Number.isInteger(maxParticipants) || maxParticipants < 1) throw new Error("عدد المقاعد يجب أن يكون رقمًا صحيحًا أكبر من صفر.");
      const { data, error: insertError } = await getSupabaseBrowserClient()
        .from("tournaments")
        .insert({
          name: String(formData.get("name") ?? "").trim(),
          game: String(formData.get("game") ?? ""),
          starts_at: new Date(startsAt).toISOString(),
          prize_amount: prizeAmount,
          max_participants: maxParticipants,
          mode: String(formData.get("mode") ?? "أونلاين"),
          category: String(formData.get("category") ?? "فردي") as Tournament["category"],
          status: String(formData.get("status") ?? "قريبًا") as Tournament["status"],
          art: String(formData.get("art") ?? "valorant"),
          mark: String(formData.get("mark") ?? "GX"),
        })
        .select("*")
        .single();
      if (insertError) throw insertError;
      setTournaments((current) => [...current, data].sort((a, b) => a.starts_at.localeCompare(b.starts_at)));
      setMetrics((current) => ({ ...current, tournaments: current.tournaments + 1 }));
      form.reset();
      setMessage(`تم إنشاء بطولة «${data.name}».`);
    } catch (createError) {
      setError(getErrorMessage(createError));
    } finally {
      setSavingTournament(false);
    }
  }

  async function updateTournamentStatus(tournament: Tournament, status: Tournament["status"]) {
    if (tournament.status === status) return;
    setError("");
    setMessage("");
    const { data, error: updateError } = await getSupabaseBrowserClient()
      .from("tournaments")
      .update({ status })
      .eq("id", tournament.id)
      .select("*")
      .single();
    if (updateError) {
      setError(getErrorMessage(updateError));
      return;
    }
    setTournaments((current) => current.map((item) => item.id === data.id ? data : item));
    setMessage(`تم تحديث حالة «${data.name}».`);
  }

  async function reviewRegistration(registration: Registration, status: ReviewStatus) {
    setReviewingRegistrationId(registration.id);
    setError("");
    setMessage("");
    const { error: reviewError } = await getSupabaseBrowserClient().rpc("review_tournament_registration", {
      p_registration_id: registration.id,
      p_status: status,
    });
    if (reviewError) {
      setError(getErrorMessage(reviewError));
      setReviewingRegistrationId(null);
      return;
    }
    setRegistrations((current) => current.map((item) => item.id === registration.id
      ? { ...item, status, reviewed_by: user?.id ?? null, reviewed_at: new Date().toISOString() }
      : item));
    let deliveryNote = "";
    try {
      const { data: sessionData, error: sessionError } = await getSupabaseBrowserClient().auth.getSession();
      if (sessionError) throw sessionError;
      const token = sessionData.session?.access_token;
      if (!token) throw new Error("انتهت الجلسة؛ أعد تسجيل الدخول لإرسال البريد.");
      const response = await fetch("/api/notifications/email", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ action: "tournament_registration_status", registrationId: registration.id }),
      });
      const result = await response.json() as { error?: string; skipped?: boolean };
      if (!response.ok) throw new Error(result.error ?? "تعذر إرسال بريد تحديث التسجيل.");
      if (result.skipped) deliveryNote = " لم يُرسل بريد لأن اللاعب أوقف تحديثات البطولات.";
    } catch (emailError) {
      deliveryNote = ` تعذر إرسال البريد: ${getErrorMessage(emailError)}`;
    }
    setMessage(`${status === "approved" ? "تم قبول التسجيل وإضافة المشارك إلى البطولة." : status === "waitlisted" ? "تم نقل التسجيل إلى قائمة الانتظار." : "تم رفض التسجيل."}${deliveryNote}`);
    setReviewingRegistrationId(null);
  }

  async function createArticle(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);
    const title = String(formData.get("title") ?? "").trim();
    const slug = String(formData.get("slug") ?? "").trim().toLocaleLowerCase()
      .replace(/[\s_]+/g, "-")
      .replace(/[^a-z0-9\u0600-\u06ff-]/g, "")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "");
    const body = String(formData.get("body") ?? "").trim();
    const status = formData.get("status");
    if (!slug) {
      setError("أدخل رابطًا مميزًا صالحًا للمقال.");
      return;
    }
    if (!title || !body || (status !== "draft" && status !== "published")) {
      setError("عنوان المقال ونصه وحالته مطلوبة.");
      return;
    }
    setSavingArticle(true);
    setError("");
    setMessage("");
    try {
      const { data, error: insertError } = await getSupabaseBrowserClient().from("articles").insert({
        title,
        slug,
        cover_image: String(formData.get("cover_image") ?? "").trim() || null,
        category: String(formData.get("category") ?? "news").trim() || "news",
        body,
        status,
        author_id: user?.id ?? null,
        published_at: status === "published" ? new Date().toISOString() : null,
      }).select("*").single();
      if (insertError) throw insertError;
      setArticles((current) => [data, ...current].slice(0, 8));
      form.reset();
      setMessage(status === "published" ? "تم نشر المقال." : "تم حفظ المقال كمسودة.");
    } catch (createError) {
      setError(getErrorMessage(createError));
    } finally {
      setSavingArticle(false);
    }
  }

  async function addTournamentResult(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user || !selectedTournamentId) return;
    const form = event.currentTarget;
    const formData = new FormData(form);
    const participantId = Number(formData.get("participant_id"));
    const rank = Number(formData.get("rank"));
    const points = Number(formData.get("points"));
    if (!participants.some((participant) => participant.id === participantId)) {
      setError("اختر مشاركًا معتمدًا في البطولة.");
      return;
    }
    if (!Number.isInteger(rank) || rank < 1 || !Number.isInteger(points) || points < 0) {
      setError("المركز يجب أن يكون موجبًا والنقاط عددًا غير سالب.");
      return;
    }
    setSavingResult(true);
    setError("");
    setMessage("");
    try {
      const { error: insertError } = await getSupabaseBrowserClient().from("tournament_results").upsert({
        tournament_id: Number(selectedTournamentId),
        participant_id: participantId,
        rank,
        points,
        prize: String(formData.get("prize") ?? "").trim(),
        result_notes: String(formData.get("result_notes") ?? "").trim(),
        created_by: user.id,
        updated_at: new Date().toISOString(),
      }, { onConflict: "tournament_id,participant_id" });
      if (insertError) throw insertError;
      form.reset();
      setMessage("تم حفظ نتيجة المشارك.");
    } catch (saveError) {
      setError(getErrorMessage(saveError));
    } finally {
      setSavingResult(false);
    }
  }

  async function publishTournamentUpdate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user || !selectedTournamentId) return;
    const form = event.currentTarget;
    const formData = new FormData(form);
    setSavingUpdate(true);
    setError("");
    setMessage("");
    try {
      const { error: insertError } = await getSupabaseBrowserClient().from("tournament_updates").insert({
        tournament_id: Number(selectedTournamentId),
        title: String(formData.get("title") ?? "").trim(),
        body: String(formData.get("body") ?? "").trim(),
        type: "announcement",
        created_by: user.id,
      });
      if (insertError) throw insertError;
      form.reset();
      setMessage("تم نشر تحديث البطولة.");
    } catch (publishError) {
      setError(getErrorMessage(publishError));
    } finally {
      setSavingUpdate(false);
    }
  }

  async function updateReport(report: UserReport, status: "reviewing" | "resolved" | "dismissed") {
    if (!user) return;
    setUpdatingReportId(report.id);
    setError("");
    setMessage("");
    const resolved = status === "resolved" || status === "dismissed";
    const { data, error: updateError } = await getSupabaseBrowserClient().from("user_reports")
      .update({ status, resolved_by: resolved ? user.id : null, resolved_at: resolved ? new Date().toISOString() : null })
      .eq("id", report.id)
      .select("*")
      .single();
    if (updateError) setError(getErrorMessage(updateError));
    else {
      setReports((current) => current.map((item) => item.id === data.id ? data : item));
      setMessage("تم تحديث حالة البلاغ.");
    }
    setUpdatingReportId(null);
  }

  async function sendAnnouncement(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user) return;
    const form = event.currentTarget;
    setSendingBroadcast(true);
    setError("");
    setMessage("");
    const formData = new FormData(form);
    const subject = String(formData.get("subject") ?? "").trim();
    const text = String(formData.get("text") ?? "").trim();
    try {
      const supabase = getSupabaseBrowserClient();
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      if (sessionError) throw sessionError;
      const token = sessionData.session?.access_token;
      if (!token) throw new Error("انتهت جلستك. سجّل الدخول من جديد.");
      const response = await fetch("/api/notifications/email", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ action: "broadcast", subject, text }),
      });
      const result = await response.json() as { error?: string; sent?: number; skipped?: boolean; auditWarning?: boolean };
      if (!response.ok) throw new Error(result.error ?? "تعذر إرسال الإعلان.");
      setMessage(result.skipped
        ? "لا يوجد مستخدمون اشتركوا في إعلانات البريد بعد."
        : `تم إرسال الإعلان إلى ${result.sent ?? 0} مشترك.${result.auditWarning ? " تعذر حفظه في سجل النشاط." : ""}`);
      form.reset();
    } catch (sendError) {
      setError(getErrorMessage(sendError));
    } finally {
      setSendingBroadcast(false);
    }
  }

  function exportTournaments() {
    const csvRows = [
      ["الاسم", "اللعبة", "الفئة", "الحالة", "الموعد", "المقاعد", "المسجلون"],
      ...visibleTournaments.map((tournament) => [
        tournament.name,
        tournament.game,
        tournament.category,
        tournament.status,
        tournament.starts_at,
        String(tournament.max_participants),
        String(tournament.registered_count),
      ]),
    ];
    const csv = `\uFEFF${csvRows.map((row) => row.map((field) => `"${field.replace(/"/g, '""')}"`).join(",")).join("\r\n")}`;
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "grandx-tournaments.csv";
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setMessage("تم تصدير تقرير البطولات.");
  }

  async function signOut() {
    const { error: signOutError } = await getSupabaseBrowserClient().auth.signOut();
    if (signOutError) setError(getErrorMessage(signOutError));
    else router.push("/");
  }

  if (loading) {
    return <main className="dashboard-loading" dir="rtl"><LoaderCircle className="loading-spinner" size={25} /> جارٍ التحقق من الصلاحيات...</main>;
  }

  if (!user || !role) {
    return (
      <main className="dashboard-auth" dir="rtl">
        <div className="dashboard-auth-card">
          <span className="dashboard-emblem dashboard-emblem-warning"><Shield size={23} /></span>
          <span className="dashboard-kicker">منطقة محمية</span>
          <h1>{user ? "لا تملك صلاحية الإدارة" : "سجّل الدخول كمسؤول"}</h1>
          <p>{user ? "تحتاج إلى دور مسؤول للوصول إلى أدوات الإدارة. تواصل مع مالك المنصة إذا كنت تعتقد أن هذا خطأ." : "لوحة الإدارة متاحة فقط للحسابات التي مُنحت صلاحية إدارية."}</p>
          <Link className="dashboard-primary" href={user ? "/dashboard" : "/"}>{user ? "العودة إلى لوحة اللاعب" : "العودة للموقع"} <ArrowUpLeft size={16} /></Link>
        </div>
      </main>
    );
  }

  return (
    <main className="admin-page" dir="rtl">
      <aside className="admin-sidebar">
        <Link className="dashboard-brand admin-brand" href="/"><span>G<span>X</span></span><b>GRAND<span>X</span></b></Link>
        <div className="admin-sidebar-label">مساحة العمل</div>
        <nav className="admin-sidebar-nav" aria-label="أقسام الإدارة">
          {adminSections.map((section) => {
            const Icon = section.icon;
            const isActive = activeAdminSection === section.id;
            return (
              <a
                className={`admin-side-link ${isActive ? "admin-side-active" : ""}`}
                href={`#${section.id}`}
                key={section.id}
                aria-current={isActive ? "location" : undefined}
                onClick={() => setActiveAdminSection(section.id)}
              >
                <Icon size={17} />{section.label}
              </a>
            );
          })}
        </nav>
        <div className="admin-sidebar-bottom"><Shield size={16} /><span><strong>{role === "super_admin" ? "مسؤول أعلى" : "مسؤول"}</strong><small>صلاحية موثقة</small></span></div>
      </aside>

      <div className="admin-main">
        <header className="admin-header">
          <div className="admin-header-title"><span>إدارة GrandX</span><strong>{adminSections.find((section) => section.id === activeAdminSection)?.label ?? "لوحة التحكم"}</strong></div>
          <div className="admin-header-actions">
            <Link href="/dashboard" className="admin-user-link">لوحة اللاعب <ArrowUpLeft size={14} /></Link>
            <span className="admin-account-label">{user.email}</span>
            <button className="dashboard-icon-action" onClick={() => void signOut()} aria-label="تسجيل الخروج"><LogOut size={17} /></button>
          </div>
        </header>

        <div className="admin-content" id="overview">
          <div className="dashboard-breadcrumb"><Link href="/">جراند إكس</Link><ChevronLeft size={14} /><strong>لوحة الإدارة</strong></div>
          <section className="admin-page-heading">
            <div><span className="dashboard-kicker"><span className="admin-live-dot" /> مركز إدارة المنصة</span><h1>أهلًا، {user.user_metadata.display_name || user.email?.split("@")[0]}</h1><p>نظرة عامة على نشاط مجتمع GrandX وأدوات الإدارة السريعة.</p></div>
            <button className="dashboard-secondary-action" onClick={exportTournaments}><Download size={15} /> تصدير تقرير البطولات</button>
          </section>

          {error && <div className="dashboard-alert dashboard-alert-error" role="alert"><CircleAlert size={16} />{error}</div>}
          {message && <div className="dashboard-alert dashboard-alert-success" role="status"><CheckCircle2 size={16} />{message}</div>}

          <section className="admin-metric-grid" aria-label="مؤشرات المنصة">
            <article className="admin-metric-card"><span className="admin-metric-icon admin-metric-lime"><UsersRound size={18} /></span><span>المستخدمون</span><strong>{metrics.users.toLocaleString("ar-PS")}</strong><small>حسابات مسجلة</small></article>
            <article className="admin-metric-card"><span className="admin-metric-icon admin-metric-purple"><Shield size={18} /></span><span>الفرق</span><strong>{metrics.teams.toLocaleString("ar-PS")}</strong><small>فرق في المجتمع</small></article>
            <article className="admin-metric-card"><span className="admin-metric-icon admin-metric-orange"><Trophy size={18} /></span><span>البطولات</span><strong>{metrics.tournaments.toLocaleString("ar-PS")}</strong><small>{liveTournaments} جارية الآن</small></article>
            <article className="admin-metric-card"><span className="admin-metric-icon admin-metric-blue"><UsersRound size={18} /></span><span>التسجيلات</span><strong>{metrics.registrations.toLocaleString("ar-PS")}</strong><small>طلبات مشاركة بالبطولات</small></article>
          </section>

          <section className="admin-insight-grid" aria-label="تحليلات المجتمع">
            <article className="dashboard-panel admin-insight-card"><span className="dashboard-kicker">آخر 30 يومًا</span><strong>{analytics.newUsers30d.toLocaleString("ar-PS")}</strong><small>مستخدم جديد</small></article>
            <article className="dashboard-panel admin-insight-card"><span className="dashboard-kicker">الألعاب الأكثر اختيارًا</span>{analytics.popularGames.length ? analytics.popularGames.slice(0, 3).map((item) => <span className="admin-insight-row" key={item.name}><strong>{item.name}</strong><small>{item.count.toLocaleString("ar-PS")} لاعب</small></span>) : <small>لا توجد بيانات كافية بعد.</small>}</article>
            <article className="dashboard-panel admin-insight-card"><span className="dashboard-kicker">المدن الأكثر نشاطًا</span>{analytics.topCities.length ? analytics.topCities.slice(0, 3).map((item) => <span className="admin-insight-row" key={item.name}><strong>{item.name}</strong><small>{item.count.toLocaleString("ar-PS")} لاعب</small></span>) : <small>لا توجد بيانات كافية بعد.</small>}</article>
          </section>

          <div className="admin-dashboard-grid">
            <section className="dashboard-panel admin-tournament-panel" id="tournaments">
              <div className="dashboard-panel-heading admin-table-heading">
                <div><span className="dashboard-kicker">إدارة المنافسات</span><h2>البطولات</h2><p>أنشئ بطولة جديدة أو حدّث حالة التسجيل.</p></div>
                <button className="dashboard-primary" onClick={() => document.getElementById("create-tournament")?.scrollIntoView({ behavior: "smooth" })}><Plus size={15} /> إنشاء بطولة</button>
              </div>
              <div className="admin-table-tools">
                <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="ابحث عن بطولة أو لعبة..." aria-label="البحث عن بطولة" />
                <label className="admin-select"><select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} aria-label="تصفية حسب الحالة"><option value="all">كل الحالات</option>{tournamentStatuses.map((status) => <option key={status} value={status}>{status}</option>)}</select><ChevronDown size={14} /></label>
              </div>
              <div className="admin-table-wrap">
                <table className="admin-table">
                  <thead><tr><th>البطولة</th><th>اللعبة</th><th>الموعد</th><th>المشاركون</th><th>الحالة</th></tr></thead>
                  <tbody>
                    {visibleTournaments.map((tournament) => (
                      <tr key={tournament.id}>
                        <td><strong>{tournament.name}</strong><small>{tournament.category} · {tournament.mode}</small></td>
                        <td>{tournament.game}</td>
                        <td>{formatAdminDate(tournament.starts_at)}</td>
                        <td>{tournament.registered_count} / {tournament.max_participants}</td>
                        <td><label className="admin-status-select"><select value={tournament.status} onChange={(event) => void updateTournamentStatus(tournament, event.target.value as Tournament["status"])} aria-label={`حالة ${tournament.name}`}>{tournamentStatuses.map((status) => <option key={status} value={status}>{status}</option>)}</select><ChevronDown size={12} /></label></td>
                      </tr>
                    ))}
                    {!visibleTournaments.length && <tr><td className="admin-table-empty" colSpan={5}>لا توجد بطولات تطابق البحث أو الفلتر الحالي.</td></tr>}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="dashboard-panel admin-create-panel" id="create-tournament">
              <div className="dashboard-panel-heading"><div><span className="dashboard-kicker">إجراء سريع</span><h2>إنشاء بطولة</h2><p>أضف منافسة جديدة إلى دليل الموقع.</p></div><Plus size={18} className="dashboard-heading-icon" /></div>
              <form className="admin-create-form" onSubmit={createTournament}>
                <label>اسم البطولة<input name="name" required maxLength={100} placeholder="مثال: كأس جراند إكس" /></label>
                <label>اللعبة<select name="game" defaultValue="Valorant">{["Valorant", "Rocket League", "League of Legends", "EA SPORTS FC 25"].map((game) => <option key={game}>{game}</option>)}</select></label>
                <label>موعد البداية<input name="starts_at" required type="datetime-local" /></label>
                <div className="admin-form-row">
                  <label>الجائزة (USD)<input name="prize_amount" required type="number" min="0" step="1" defaultValue="0" /></label>
                  <label>المقاعد<input name="max_participants" required type="number" min="1" step="1" defaultValue="32" /></label>
                </div>
                <div className="admin-form-row">
                  <label>الفئة<select name="category"><option value="فرق">فرق</option><option value="فردي">فردي</option></select></label>
                  <label>الحالة<select name="status"><option value="قريبًا">قريبًا</option><option value="التسجيل مفتوح">التسجيل مفتوح</option></select></label>
                </div>
                <label>المكان أو النمط<input name="mode" defaultValue="أونلاين" maxLength={40} /></label>
                <input type="hidden" name="art" value="valorant" />
                <input type="hidden" name="mark" value="GX" />
                <button className="dashboard-primary admin-submit-button" type="submit" disabled={savingTournament}>{savingTournament ? "جارٍ الإنشاء..." : "إنشاء البطولة"} <ArrowUpLeft size={15} /></button>
              </form>
            </section>

            <section className="dashboard-panel admin-registrations-panel" id="registrations">
              <div className="dashboard-panel-heading"><div><span className="dashboard-kicker">آخر الطلبات</span><h2>تسجيلات البطولات</h2><p>أحدث المشاركات المقدمة من اللاعبين.</p></div><span className="dashboard-muted-count">{metrics.registrations} تسجيل</span></div>
              {registrations.length ? (
                <div className="admin-registration-list">
                  {registrations.map((registration) => (
                    <article className="admin-registration-row" key={registration.id}>
                      <span className="admin-registration-icon"><UsersRound size={15} /></span>
                      <span><strong>{tournamentNames.get(registration.tournament_id) ?? `بطولة #${registration.tournament_id}`}</strong><small>معرّف اللاعب: {registration.user_id.slice(0, 8)}… · {registration.status === "pending" ? "قيد المراجعة" : registration.status === "approved" ? "مقبول" : registration.status === "waitlisted" ? "قائمة الانتظار" : "مرفوض"}</small></span>
                      <div className="admin-registration-actions">
                        {registration.status === "pending" && <>
                          <button className="dashboard-primary" type="button" onClick={() => void reviewRegistration(registration, "approved")} disabled={reviewingRegistrationId === registration.id}>{reviewingRegistrationId === registration.id ? "جارٍ..." : "قبول"}</button>
                          <button className="dashboard-secondary-action" type="button" onClick={() => void reviewRegistration(registration, "waitlisted")} disabled={reviewingRegistrationId === registration.id}>انتظار</button>
                          <button className="dashboard-secondary-action" type="button" onClick={() => void reviewRegistration(registration, "rejected")} disabled={reviewingRegistrationId === registration.id}>رفض</button>
                        </>}
                        <time>{formatAdminDate(registration.created_at)}</time>
                      </div>
                    </article>
                  ))}
                </div>
              ) : <div className="dashboard-empty-state"><UsersRound size={20} /><strong>لا توجد تسجيلات بعد</strong><span>ستظهر طلبات المشاركة الجديدة هنا.</span></div>}
            </section>

            <section className="dashboard-panel admin-email-panel" id="announcements">
              <div className="dashboard-panel-heading"><div><span className="dashboard-kicker"><Mail size={13} /> تواصل مع المجتمع</span><h2>إعلان بالبريد الإلكتروني</h2><p>يرسل فقط إلى المستخدمين الذين فعّلوا اشتراك الإعلانات.</p></div><Mail size={18} className="dashboard-heading-icon" /></div>
              <form className="admin-create-form" onSubmit={sendAnnouncement}>
                <label>عنوان الرسالة<input name="subject" required maxLength={120} placeholder="عنوان الإعلان" /></label>
                <label>نص الرسالة<textarea name="text" required maxLength={4000} rows={5} placeholder="اكتب إعلانًا واضحًا للمجتمع..." /></label>
                <p className="admin-email-consent"><Shield size={13} /> تُرسل الرسالة للمشتركين فقط. لا تُرسل إلى من أوقف الإشعارات.</p>
                <button className="dashboard-primary admin-submit-button" type="submit" disabled={sendingBroadcast}>{sendingBroadcast ? "جارٍ الإرسال..." : "إرسال للمشتركين"} <ArrowUpLeft size={15} /></button>
              </form>
            </section>

            <section className="dashboard-panel admin-activity-panel" id="activity">
              <div className="dashboard-panel-heading"><div><span className="dashboard-kicker">الشفافية والمراجعة</span><h2>سجل النشاط</h2><p>آخر تغييرات الإدارة على البطولات.</p></div><CalendarDays size={18} className="dashboard-heading-icon" /></div>
              {activity.length ? (
                <div className="admin-activity-list">
                  {activity.map((entry) => (
                    <article className="admin-activity-row" key={entry.id}>
                      <span className={`admin-activity-dot activity-${entry.action}`} />
                      <span><strong>{entry.action === "insert" ? "إنشاء بطولة" : entry.action === "update" ? "تحديث بطولة" : "حذف بطولة"}</strong><small>{entry.entity_type} #{entry.entity_id ?? "—"}</small></span>
                      <time>{formatAdminDate(entry.created_at)}</time>
                    </article>
                  ))}
                </div>
              ) : <div className="dashboard-empty-compact">ستظهر الإجراءات الإدارية هنا بعد تطبيق سجل التدقيق.</div>}
            </section>

            <section className="dashboard-panel admin-results-panel" id="results">
              <div className="dashboard-panel-heading"><div><span className="dashboard-kicker">إدارة البطولة</span><h2>النتائج والتحديثات</h2><p>أضف ترتيب المشاركين وانشر التحديثات للمسجلين.</p></div><Trophy size={18} className="dashboard-heading-icon" /></div>
              <label className="admin-tournament-picker">البطولة<select value={selectedTournamentId} onChange={(event) => setSelectedTournamentId(event.currentTarget.value)} disabled={!tournaments.length}><option value="">اختر بطولة</option>{tournaments.map((tournament) => <option value={tournament.id} key={tournament.id}>{tournament.name}</option>)}</select></label>
              <form className="admin-create-form" onSubmit={addTournamentResult}>
                <strong className="admin-form-subheading">إضافة نتيجة</strong>
                <label>المشارك<select name="participant_id" required defaultValue="" disabled={!participants.length}><option value="" disabled>اختر مشاركًا معتمدًا</option>{participants.map((participant) => <option key={participant.id} value={participant.id}>{participant.participant_type === "team" ? `فريق #${participant.team_id}` : `لاعب ${participant.user_id?.slice(0, 8) ?? ""}`}</option>)}</select></label>
                <div className="admin-form-row">
                  <label>المركز<input name="rank" type="number" min="1" step="1" required /></label>
                  <label>النقاط<input name="points" type="number" min="0" step="1" defaultValue="0" required /></label>
                </div>
                <label>الجائزة<input name="prize" maxLength={120} placeholder="اختياري" /></label>
                <label>ملاحظات النتيجة<textarea name="result_notes" maxLength={1000} rows={2} /></label>
                <button className="dashboard-primary admin-submit-button" type="submit" disabled={savingResult || !participants.length}>{savingResult ? "جارٍ الحفظ..." : "حفظ النتيجة"}</button>
              </form>
              <form className="admin-create-form admin-tournament-update-form" onSubmit={publishTournamentUpdate}>
                <strong className="admin-form-subheading">نشر تحديث</strong>
                <label>العنوان<input name="title" required maxLength={120} /></label>
                <label>النص<textarea name="body" required maxLength={2000} rows={3} /></label>
                <button className="dashboard-secondary-action admin-submit-button" type="submit" disabled={savingUpdate || !selectedTournamentId}>{savingUpdate ? "جارٍ النشر..." : "نشر التحديث"}</button>
              </form>
            </section>

            <section className="dashboard-panel admin-content-panel" id="content">
              <div className="dashboard-panel-heading"><div><span className="dashboard-kicker">مكتبة المحتوى</span><h2>إدارة الأخبار والمقالات</h2><p>أنشئ محتوى جديدًا كمسودة أو انشره مباشرة.</p></div><Plus size={18} className="dashboard-heading-icon" /></div>
              <form className="admin-create-form" onSubmit={createArticle}>
                <label>عنوان المقال<input name="title" required maxLength={160} /></label>
                <label>الرابط المختصر<input name="slug" required maxLength={160} dir="ltr" placeholder="grandx-community-news" /></label>
                <div className="admin-form-row">
                  <label>التصنيف<input name="category" maxLength={60} defaultValue="أخبار" /></label>
                  <label>الحالة<select name="status"><option value="draft">مسودة</option><option value="published">منشور</option></select></label>
                </div>
                <label>رابط صورة الغلاف<input name="cover_image" type="url" /></label>
                <label>نص المقال<textarea name="body" required maxLength={30000} rows={7} /></label>
                <button className="dashboard-primary admin-submit-button" type="submit" disabled={savingArticle}>{savingArticle ? "جارٍ الحفظ..." : "حفظ المقال"}</button>
              </form>
              <div className="admin-content-list">
                {articles.length ? articles.map((article) => <article key={article.id}><Link href={article.status === "published" ? `/news/${encodeURIComponent(article.slug)}` : "#content"}>{article.title}</Link><small>{article.status === "published" ? "منشور" : article.status === "draft" ? "مسودة" : "مؤرشف"}</small></article>) : <div className="dashboard-empty-compact">لا توجد مقالات بعد.</div>}
              </div>
            </section>

            <section className="dashboard-panel admin-reports-panel" id="reports">
              <div className="dashboard-panel-heading"><div><span className="dashboard-kicker">سلامة المجتمع</span><h2>البلاغات</h2><p>راجع البلاغات وحدث حالة معالجتها.</p></div><Shield size={18} className="dashboard-heading-icon" /></div>
              <div className="admin-report-list">
                {reports.length ? reports.map((report) => <article className="admin-report-row" key={report.id}>
                  <span><strong>{report.target_type} · {report.reason}</strong><small>{report.details || "لا توجد تفاصيل إضافية."} · {formatAdminDate(report.created_at)}</small></span>
                  <label className="admin-status-select"><select value={report.status} onChange={(event) => void updateReport(report, event.currentTarget.value as "reviewing" | "resolved" | "dismissed")} disabled={updatingReportId === report.id} aria-label={`حالة البلاغ ${report.id}`}><option value="open">مفتوح</option><option value="reviewing">قيد المراجعة</option><option value="resolved">تم الحل</option><option value="dismissed">مرفوض</option></select><ChevronDown size={12} /></label>
                </article>) : <div className="dashboard-empty-compact">لا توجد بلاغات حاليًا.</div>}
              </div>
            </section>
          </div>
        </div>
      </div>
    </main>
  );
}
