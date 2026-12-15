"use client";

import {
  ArrowLeft,
  ArrowUpLeft,
  Check,
  CheckCircle2,
  ChevronLeft,
  CircleUserRound,
  Gamepad2,
  ImagePlus,
  LoaderCircle,
  Shield,
  Sparkles,
  X,
} from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";
import { getSupabaseBrowserClient } from "@/lib/supabase";

type Profile = Database["public"]["Tables"]["profiles"]["Row"];

const gameOptions = [
  "Valorant",
  "PUBG MOBILE",
  "Counter-Strike 2",
  "League of Legends",
  "EA SPORTS FC 25",
  "Call of Duty",
  "Mobile Legends",
  "Free Fire",
  "Dota 2",
  "Minecraft",
  "Rocket League",
];
const interestOptions = [
  ["tournaments", "البطولات"],
  ["teams", "الفرق"],
  ["content", "المحتوى"],
  ["streaming", "البث وصناعة المحتوى"],
  ["development", "تطوير الألعاب"],
  ["design", "التصميم"],
  ["jobs", "الوظائف والفرص"],
  ["courses", "الدورات والتعلم"],
  ["news", "الأخبار"],
  ["offers", "العروض"],
] as const;
const socialFields = [
  ["discord", "Discord"],
  ["twitch", "Twitch"],
  ["youtube", "YouTube"],
  ["tiktok", "TikTok"],
  ["instagram", "Instagram"],
  ["behance", "Behance"],
  ["github", "GitHub"],
  ["website", "موقعك الشخصي"],
] as const;
const skillLabels: Record<NonNullable<Profile["skill_level"]>, string> = {
  beginner: "مبتدئ",
  intermediate: "متوسط",
  advanced: "متقدم",
  professional: "محترف",
};

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  return "تعذر حفظ إعداد ملفك. حاول مرة أخرى.";
}

function readSocialLinks(value: Profile["social_links"]): Record<string, string> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return Object.fromEntries(
    Object.entries(value).filter((entry): entry is [string, string] => typeof entry[1] === "string"),
  );
}

export default function OnboardingPage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [step, setStep] = useState(0);
  const [favoriteGames, setFavoriteGames] = useState<string[]>([]);
  const [skillLevel, setSkillLevel] = useState<Profile["skill_level"]>(null);
  const [interests, setInterests] = useState<string[]>([]);
  const [bio, setBio] = useState("");
  const [socialLinks, setSocialLinks] = useState<Record<string, string>>({});
  const [isPublic, setIsPublic] = useState(false);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      try {
        const supabase = getSupabaseBrowserClient();
        const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
        if (sessionError) throw sessionError;
        const currentUser = sessionData.session?.user ?? null;
        if (!active) return;
        setUser(currentUser);
        if (!currentUser) return;

        const { data, error: profileError } = await supabase.rpc("get_my_profile").maybeSingle();
        if (profileError) throw profileError;
        if (!active) return;
        if (data) {
          setProfile(data);
          setFavoriteGames(data.favorite_games);
          setSkillLevel(data.skill_level);
          setInterests(data.interests);
          setBio(data.bio);
          setSocialLinks(readSocialLinks(data.social_links));
          setIsPublic(data.is_public);
          setAvatarPreview(data.avatar_url ?? "");
        }
      } catch (loadError) {
        if (active) setError(getErrorMessage(loadError));
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadProfile();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (avatarPreview.startsWith("blob:")) URL.revokeObjectURL(avatarPreview);
    };
  }, [avatarPreview]);

  const selectedGameLabel = useMemo(
    () => favoriteGames.length ? favoriteGames.join("، ") : "لم تختر لعبة بعد",
    [favoriteGames],
  );
  const accountTypeLabel = {
    player: "لاعب",
    streamer: "ستريمر / صانع محتوى",
    developer: "مطور ألعاب",
    designer: "مصمم",
    organizer: "منظم بطولات",
    company: "شركة / متجر",
    university: "جامعة / مؤسسة",
  }[profile?.account_type ?? "player"];

  function toggleValue(value: string, values: string[], update: (next: string[]) => void) {
    update(values.includes(value) ? values.filter((item) => item !== value) : [...values, value]);
  }

  function continueToNextStep() {
    setError("");
    if (step === 0 && favoriteGames.length === 0) {
      setError("اختر لعبة واحدة على الأقل للمتابعة.");
      return;
    }
    if (step === 1 && (!skillLevel || interests.length === 0)) {
      setError("اختر مستوى مهارتك واهتمامًا واحدًا على الأقل.");
      return;
    }
    setStep((current) => Math.min(current + 1, 3));
  }

  function selectAvatar(file: File | undefined) {
    setError("");
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("اختر صورة بصيغة JPG أو PNG أو WebP.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("يجب ألا يتجاوز حجم الصورة 5 ميغابايت.");
      return;
    }
    const preview = URL.createObjectURL(file);
    setAvatarFile(file);
    setAvatarPreview(preview);
  }

  async function completeOnboarding() {
    if (!user) return;
    setSaving(true);
    setError("");
    try {
      const supabase = getSupabaseBrowserClient();
      let avatarUrl = profile?.avatar_url ?? null;
      if (avatarFile) {
        const { error: uploadError } = await supabase.storage
          .from("avatars")
          .upload(`${user.id}/avatar`, avatarFile, {
            upsert: true,
            contentType: avatarFile.type,
            cacheControl: "3600",
          });
        if (uploadError) throw uploadError;
        avatarUrl = supabase.storage.from("avatars").getPublicUrl(`${user.id}/avatar`).data.publicUrl;
      }

      const nextSocialLinks: Record<string, string> = {};
      for (const [key, value] of Object.entries(socialLinks)) {
        const trimmed = value.trim();
        if (!trimmed) continue;
        let parsed: URL;
        try {
          parsed = new URL(trimmed);
        } catch {
          throw new Error(`رابط ${socialFields.find(([field]) => field === key)?.[1] ?? key} غير صالح.`);
        }
        if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
          throw new Error("يجب أن يبدأ رابط التواصل بـ https:// أو http://.");
        }
        nextSocialLinks[key] = parsed.toString();
      }

      const { error: saveError } = await supabase
        .from("profiles")
        .upsert({
          id: user.id,
          favorite_games: favoriteGames,
          skill_level: skillLevel,
          interests,
          bio: bio.trim(),
          social_links: nextSocialLinks,
          is_public: isPublic,
          avatar_url: avatarUrl,
          onboarding_completed: true,
          updated_at: new Date().toISOString(),
        });
      if (saveError) throw saveError;
      const { data, error: profileError } = await supabase.rpc("get_my_profile").maybeSingle();
      if (profileError) throw profileError;
      if (!data) throw new Error("تعذر تحميل ملفك بعد حفظه.");
      setProfile(data);
      router.push("/dashboard");
    } catch (saveError) {
      setError(getErrorMessage(saveError));
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <main className="onboarding-state" dir="rtl"><LoaderCircle className="loading-spinner" size={24} /> جارٍ تحميل إعداد الملف...</main>;
  }

  if (!user) {
    return (
      <main className="dashboard-auth" dir="rtl">
        <div className="dashboard-auth-card">
          <span className="dashboard-emblem"><CircleUserRound size={23} /></span>
          <span className="dashboard-kicker">إعداد الملف</span>
          <h1>سجّل الدخول للمتابعة</h1>
          <p>إعداد الملف الشخصي متاح لأعضاء GrandX فقط.</p>
          <Link className="dashboard-primary" href="/">العودة وتسجيل الدخول <ArrowUpLeft size={16} /></Link>
        </div>
      </main>
    );
  }

  return (
    <main className="onboarding-page" dir="rtl">
      <header className="dashboard-topbar">
        <Link className="dashboard-brand" href="/" aria-label="GrandX الرئيسية"><span>G<span>X</span></span><b>GRAND<span>X</span></b></Link>
        <Link className="dashboard-nav-link" href="/dashboard">لوحة اللاعب <ArrowLeft size={14} /></Link>
      </header>
      <div className="onboarding-container">
        <div className="dashboard-breadcrumb"><Link href="/">جراند إكس</Link><ChevronLeft size={14} /><strong>إعداد الملف الشخصي</strong></div>
        <section className="onboarding-card">
          <div className="onboarding-intro">
            <span className="dashboard-kicker"><Sparkles size={14} /> خطوتك الأولى</span>
            <h1>عرّفنا عليك، <span>{profile?.display_name || user.user_metadata.display_name || user.email?.split("@")[0]}</span></h1>
            <p>خصص ملفك لتجد البطولات والفرق والفرص المناسبة لك.</p>
          </div>
          <div className="onboarding-progress" aria-label={`الخطوة ${step + 1} من 4`}>
            {["الألعاب", "المهارات", "الملف", "مراجعة"].map((label, index) => (
              <div className={`onboarding-step ${step >= index ? "onboarding-step-active" : ""}`} key={label}>
                <span>{step > index ? <Check size={14} /> : index + 1}</span><small>{label}</small>
              </div>
            ))}
          </div>

          {error && <div className="dashboard-alert dashboard-alert-error" role="alert">{error}</div>}

          {step === 0 && (
            <section className="onboarding-section">
              <div className="onboarding-section-heading"><span className="onboarding-section-icon"><Gamepad2 size={19} /></span><div><h2>ما الألعاب التي تحبها؟</h2><p>اختر لعبة واحدة على الأقل. يمكنك اختيار أكثر من لعبة.</p></div></div>
              <div className="onboarding-game-grid">
                {gameOptions.map((game) => (
                  <label className="onboarding-choice" key={game}>
                    <input type="checkbox" checked={favoriteGames.includes(game)} onChange={() => toggleValue(game, favoriteGames, setFavoriteGames)} />
                    <span><Gamepad2 size={15} />{game}<Check size={14} /></span>
                  </label>
                ))}
              </div>
            </section>
          )}

          {step === 1 && (
            <section className="onboarding-section">
              <div className="onboarding-section-heading"><span className="onboarding-section-icon"><Shield size={19} /></span><div><h2>اختر مستواك واهتماماتك</h2><p>نستخدم هذه المعلومات لتخصيص تجربتك.</p></div></div>
              <fieldset className="onboarding-fieldset">
                <legend>مستوى المهارة العام</legend>
                <div className="onboarding-skill-options">
                  {(Object.entries(skillLabels) as Array<[NonNullable<Profile["skill_level"]>, string]>).map(([value, label]) => (
                    <label className={`onboarding-skill-option ${skillLevel === value ? "onboarding-skill-selected" : ""}`} key={value}>
                      <input type="radio" name="skill_level" value={value} checked={skillLevel === value} onChange={() => setSkillLevel(value)} />
                      {label}
                    </label>
                  ))}
                </div>
              </fieldset>
              <fieldset className="onboarding-fieldset">
                <legend>ما الذي يهمك؟ <small>اختر واحدًا على الأقل</small></legend>
                <div className="onboarding-interest-grid">
                  {interestOptions.map(([value, label]) => (
                    <label className="onboarding-interest-option" key={value}>
                      <input type="checkbox" checked={interests.includes(value)} onChange={() => toggleValue(value, interests, setInterests)} />
                      <span>{label}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            </section>
          )}

          {step === 2 && (
            <section className="onboarding-section">
              <div className="onboarding-section-heading"><span className="onboarding-section-icon"><CircleUserRound size={19} /></span><div><h2>أكمل هويتك</h2><p>الصورة والنبذة والروابط اختيارية، ويمكنك تخطيها.</p></div></div>
              <div className="onboarding-profile-fields">
                <div className="onboarding-avatar-field">
                  <span className="onboarding-avatar-preview">
                    {avatarPreview ? <Image src={avatarPreview} alt="معاينة صورة الملف الشخصي" width={48} height={48} unoptimized /> : <ImagePlus size={24} />}
                  </span>
                  <span><strong>الصورة الشخصية</strong><small>JPG أو PNG أو WebP · حتى 5MB</small></span>
                  <label className="dashboard-secondary-action">
                    اختر صورة
                    <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => selectAvatar(event.currentTarget.files?.[0])} />
                  </label>
                  {avatarFile && <button className="onboarding-remove-avatar" type="button" onClick={() => { setAvatarFile(null); setAvatarPreview(profile?.avatar_url ?? ""); }} aria-label="إزالة الصورة المختارة"><X size={15} /></button>}
                </div>
                <label className="onboarding-bio-field">نبذة قصيرة <small>حتى 250 حرفًا</small><textarea maxLength={250} rows={4} value={bio} onChange={(event) => setBio(event.currentTarget.value)} placeholder="حدثنا عن شغفك في الألعاب وأهدافك..." /><span>{bio.length}/250</span></label>
                <label className="checkbox-line onboarding-public-toggle">
                  <input type="checkbox" checked={isPublic} onChange={(event) => setIsPublic(event.currentTarget.checked)} />
                  <span>أظهر ملفي في دليل اللاعبين العام. لن يظهر بريدك أو رقم هاتفك.</span>
                </label>
                <fieldset className="onboarding-fieldset onboarding-social-fields">
                  <legend>روابطك الخارجية <small>اختيارية — استخدم رابطًا كاملًا</small></legend>
                  <div className="onboarding-social-grid">
                    {socialFields.map(([key, label]) => (
                          <label key={key}>{label}<input type="url" value={socialLinks[key] ?? ""} onChange={(event) => { const value = event.currentTarget.value; setSocialLinks((current) => ({ ...current, [key]: value })); }} placeholder="https://" dir="ltr" /></label>
                    ))}
                  </div>
                </fieldset>
              </div>
            </section>
          )}

          {step === 3 && (
            <section className="onboarding-section onboarding-summary">
              <span className="onboarding-success-icon"><CheckCircle2 size={25} /></span>
              <h2>راجع معلومات ملفك</h2>
              <p>يمكنك تعديل أي خطوة قبل الحفظ.</p>
              <div className="onboarding-summary-grid">
                <article><small>الاسم ونوع الحساب</small><strong>{profile?.display_name || user.user_metadata.display_name || user.email?.split("@")[0]} · {accountTypeLabel}</strong></article>
                <article><small>المدينة</small><strong>{profile?.city || "—"}</strong></article>
                <article><small>الألعاب المفضلة</small><strong>{selectedGameLabel}</strong></article>
                <article><small>مستوى المهارة</small><strong>{skillLevel ? skillLabels[skillLevel] : "—"}</strong></article>
                <article><small>الاهتمامات</small><strong>{interests.map((interest) => interestOptions.find(([value]) => value === interest)?.[1] ?? interest).join("، ") || "—"}</strong></article>
                <article><small>النبذة والروابط</small><strong>{bio.trim() ? "تمت إضافة نبذة" : "اختياري"} · {Object.values(socialLinks).filter((value) => value.trim()).length} روابط</strong></article>
              </div>
            </section>
          )}

          <div className="onboarding-actions">
            {step > 0
              ? <button className="dashboard-secondary-action" type="button" onClick={() => { setError(""); setStep((current) => current - 1); }}><ArrowLeft size={14} /> السابق</button>
              : <span className="onboarding-required-note">اختيار الألعاب مطلوب للمتابعة</span>}
            {step < 3
              ? <button className="dashboard-primary" type="button" onClick={continueToNextStep}>متابعة <ArrowUpLeft size={15} /></button>
              : <button className="dashboard-primary" type="button" onClick={() => void completeOnboarding()} disabled={saving}>{saving ? <><LoaderCircle size={15} className="loading-spinner" /> جارٍ الحفظ...</> : <>حفظ والذهاب للوحة التحكم <ArrowUpLeft size={15} /></>}</button>}
          </div>
          <div className="onboarding-privacy-note"><Shield size={13} /> لن نعرض بريدك أو رقم هاتفك في ملفك العام.</div>
        </section>
      </div>
    </main>
  );
}
