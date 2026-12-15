import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/lib/database.types";

type EmailRequest =
  | { action: "test" }
  | { action: "tournament_registration"; tournamentId: number }
  | { action: "tournament_registration_status"; registrationId: number }
  | { action: "broadcast"; subject: string; text: string };

type ResendResult = {
  id?: string;
  data?: Array<{ id: string }>;
  message?: string;
  error?: string;
};

function jsonError(message: string, status: number): Response {
  return Response.json({ error: message }, { status });
}

function readBearerToken(request: Request): string | null {
  const authorization = request.headers.get("authorization");
  if (!authorization?.startsWith("Bearer ")) return null;
  return authorization.slice("Bearer ".length).trim() || null;
}

async function sendEmail(email: {
  to: string;
  subject: string;
  text: string;
}): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!apiKey || !from) {
    throw new Error("إعداد البريد غير مكتمل. أضف RESEND_API_KEY وEMAIL_FROM إلى متغيرات الخادم.");
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ from, to: email.to, subject: email.subject, text: email.text }),
  });
  if (!response.ok) {
    const result = await response.json() as ResendResult;
    throw new Error(result.message ?? result.error ?? `تعذر الإرسال (HTTP ${response.status}).`);
  }
}

async function sendEmailBatch(emails: Array<{ to: string; subject: string; text: string }>): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!apiKey || !from) {
    throw new Error("إعداد البريد غير مكتمل. أضف RESEND_API_KEY وEMAIL_FROM إلى متغيرات الخادم.");
  }

  const response = await fetch("https://api.resend.com/emails/batch", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(emails.map((email) => ({ from, ...email }))),
  });
  if (!response.ok) {
    const result = await response.json() as ResendResult;
    throw new Error(result.message ?? result.error ?? `تعذر إرسال دفعة البريد (HTTP ${response.status}).`);
  }
}

export async function POST(request: Request): Promise<Response> {
  const token = readBearerToken(request);
  if (!token) return jsonError("يجب تسجيل الدخول لإرسال إشعارات البريد.", 401);

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return jsonError("خدمة الحسابات غير مهيأة على الخادم.", 503);

  let payload: EmailRequest;
  try {
    payload = await request.json() as EmailRequest;
  } catch {
    return jsonError("صيغة الطلب غير صالحة.", 400);
  }
  if (!payload || typeof payload !== "object" || !["test", "tournament_registration", "tournament_registration_status", "broadcast"].includes(payload.action)) {
    return jsonError("نوع إشعار البريد غير معروف.", 400);
  }

  const userClient = createClient<Database>(url, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
  const { data: userData, error: authError } = await userClient.auth.getUser(token);
  if (authError || !userData.user?.email) return jsonError("تعذر التحقق من الحساب أو لا يوجد بريد مرتبط به.", 401);
  const user = userData.user;
  const userEmail = user.email;
  if (!userEmail) return jsonError("لا يوجد بريد مرتبط بهذا الحساب.", 401);

  try {
    if (payload.action === "tournament_registration_status") {
      if (!Number.isSafeInteger(payload.registrationId) || payload.registrationId < 1) {
        return jsonError("رقم التسجيل غير صالح.", 400);
      }
      const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
      if (!serviceRoleKey) return jsonError("إشعارات حالة التسجيل غير مهيأة على الخادم.", 503);
      const serviceClient = createClient<Database>(url, serviceRoleKey, {
        auth: { autoRefreshToken: false, persistSession: false },
      });
      const { data: registration, error: registrationError } = await serviceClient.from("tournament_registrations")
        .select("id,user_id,tournament_id,status")
        .eq("id", payload.registrationId)
        .maybeSingle();
      if (registrationError) throw registrationError;
      if (!registration) return jsonError("التسجيل غير موجود.", 404);
      if (!["approved", "rejected", "waitlisted"].includes(registration.status)) {
        return jsonError("يجب مراجعة التسجيل قبل إرسال إشعار الحالة.", 409);
      }
      const { data: canManage, error: permissionError } = await userClient.rpc("can_manage_tournament", {
        p_tournament_id: registration.tournament_id,
      });
      if (permissionError) throw permissionError;
      if (!canManage) return jsonError("ليس لديك صلاحية إدارة هذه البطولة.", 403);
      const [{ data: preferences, error: preferencesError }, { data: tournament, error: tournamentError }, { data: recipientData, error: recipientError }] = await Promise.all([
        serviceClient.from("notification_preferences").select("email_enabled,tournament_updates").eq("user_id", registration.user_id).maybeSingle(),
        serviceClient.from("tournaments").select("name,starts_at").eq("id", registration.tournament_id).maybeSingle(),
        serviceClient.auth.admin.getUserById(registration.user_id),
      ]);
      if (preferencesError) throw preferencesError;
      if (tournamentError) throw tournamentError;
      if (recipientError) throw recipientError;
      if (!preferences?.email_enabled || !preferences.tournament_updates) {
        return Response.json({ skipped: true, reason: "email_disabled" });
      }
      if (!tournament || !recipientData.user.email) return jsonError("تعذر العثور على بريد اللاعب أو بيانات البطولة.", 404);
      const statusText = registration.status === "approved" ? "تم قبول طلبك" : registration.status === "waitlisted" ? "أُضيف طلبك إلى قائمة الانتظار" : "تعذر قبول طلبك";
      await sendEmail({
        to: recipientData.user.email,
        subject: `تحديث تسجيلك في ${tournament.name}`,
        text: `مرحبًا ${recipientData.user.user_metadata.display_name ?? ""}،\n\n${statusText} في بطولة ${tournament.name}.\nموعد البداية: ${new Intl.DateTimeFormat("ar-PS", { dateStyle: "long", timeStyle: "short" }).format(new Date(tournament.starts_at))}.\n\nفريق GrandX`,
      });
      return Response.json({ sent: true });
    }

    if (payload.action === "test" || payload.action === "tournament_registration") {
      if (payload.action === "tournament_registration" && (!Number.isSafeInteger(payload.tournamentId) || payload.tournamentId < 1)) {
        return jsonError("رقم البطولة غير صالح.", 400);
      }

      const { data: preferences, error: preferencesError } = await userClient
        .from("notification_preferences")
        .select("email_enabled,tournament_updates")
        .eq("user_id", user.id)
        .maybeSingle();
      if (preferencesError) throw preferencesError;
      if (!preferences?.email_enabled) return Response.json({ skipped: true, reason: "email_disabled" });

      if (payload.action === "test") {
        await sendEmail({
          to: userEmail,
          subject: "رسالة اختبار من GrandX",
          text: "تم تفعيل بريدك بنجاح. سنرسل لك تحديثات GrandX التي اخترتها.",
        });
        return Response.json({ sent: true });
      }

      if (!preferences.tournament_updates) return Response.json({ skipped: true, reason: "tournament_updates_disabled" });
      const [{ data: tournament, error: tournamentError }, { data: registration, error: registrationError }] = await Promise.all([
        userClient.from("tournaments").select("id,name,starts_at").eq("id", payload.tournamentId).maybeSingle(),
        userClient.from("tournament_registrations").select("id,status").eq("tournament_id", payload.tournamentId).eq("user_id", user.id).maybeSingle(),
      ]);
      if (tournamentError) throw tournamentError;
      if (registrationError) throw registrationError;
      if (!tournament || !registration) return jsonError("لم نتمكن من تأكيد تسجيلك في هذه البطولة.", 404);
      const isApproved = registration.status === "approved";
      await sendEmail({
        to: userEmail,
        subject: `${isApproved ? "تأكيد تسجيلك" : "استلام طلبك"} في ${tournament.name}`,
        text: `مرحبًا ${user.user_metadata.display_name ?? ""}،\n\n${isApproved ? "تم قبول تسجيلك" : "استلمنا طلب تسجيلك وهو قيد مراجعة المنظم"} في بطولة ${tournament.name}.\nموعد البداية: ${new Intl.DateTimeFormat("ar-PS", { dateStyle: "long", timeStyle: "short" }).format(new Date(tournament.starts_at))}.\n\nنتمنى لك التوفيق!\nفريق GrandX`,
      });
      return Response.json({ sent: true });
    }

    const subject = typeof payload.subject === "string" ? payload.subject.trim() : "";
    const text = typeof payload.text === "string" ? payload.text.trim() : "";
    if (!subject || subject.length > 120 || !text || text.length > 4000) {
      return jsonError("عنوان الرسالة ونصها مطلوبان، مع حد أقصى 120 و4000 حرف.", 400);
    }

    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!serviceRoleKey) return jsonError("إرسال الإعلانات غير مهيأ: أضف SUPABASE_SERVICE_ROLE_KEY إلى الخادم.", 503);
    const serviceClient = createClient<Database>(url, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const { data: adminRole, error: roleError } = await serviceClient
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id)
      .maybeSingle();
    if (roleError) throw roleError;
    if (!adminRole || !["admin", "super_admin"].includes(adminRole.role)) {
      return jsonError("إرسال إعلانات البريد متاح لمسؤولي المنصة فقط.", 403);
    }

    const { data: subscribers, error: subscribersError } = await serviceClient
      .from("notification_preferences")
      .select("user_id")
      .eq("email_enabled", true)
      .eq("announcements", true);
    if (subscribersError) throw subscribersError;
    if (!subscribers.length) return Response.json({ sent: 0, skipped: true });

    const subscribedIds = new Set(subscribers.map((subscriber) => subscriber.user_id));
    const recipients: Array<{ email: string; name: string }> = [];
    for (let page = 1; ; page += 1) {
      const { data: usersPage, error: usersError } = await serviceClient.auth.admin.listUsers({ page, perPage: 1000 });
      if (usersError) throw usersError;
      for (const recipient of usersPage.users) {
        if (recipient.email && subscribedIds.has(recipient.id)) {
          recipients.push({ email: recipient.email, name: String(recipient.user_metadata.display_name ?? "") });
        }
      }
      if (usersPage.users.length < 1000) break;
      if (recipients.length > 10000) return jsonError("عدد المشتركين يتجاوز حد الإرسال الآمن. قسّم الإعلان إلى حملات أصغر.", 413);
    }

    let sent = 0;
    for (let index = 0; index < recipients.length; index += 100) {
      const batch = recipients.slice(index, index + 100).map((recipient) => ({
        to: recipient.email,
        subject,
        text: `${recipient.name ? `مرحبًا ${recipient.name}،\n\n` : ""}${text}\n\n— فريق GrandX\n\nلإيقاف هذه الرسائل، غيّر تفضيلات البريد من لوحة اللاعب.`,
      }));
      try {
        await sendEmailBatch(batch);
        sent += batch.length;
      } catch (sendError) {
        console.error("GrandX email announcement delivery failed", sendError);
        return jsonError(`توقف الإرسال بعد ${sent} رسالة بسبب خطأ لدى مزوّد البريد. تحقق من الإعدادات ثم أعد المحاولة.`, 502);
      }
    }

    const { error: auditError } = await serviceClient.from("audit_logs").insert({
      actor_id: user.id,
      action: "email_broadcast",
      entity_type: "notification",
      details: { subject, sent },
    });
    if (auditError) console.error("GrandX email announcement audit failed", auditError);
    return Response.json({ sent, auditWarning: Boolean(auditError) });
  } catch (error) {
    console.error("GrandX email notification request failed", error);
    const message = error instanceof Error ? error.message : "تعذر إرسال إشعار البريد.";
    return jsonError(message, 502);
  }
}
