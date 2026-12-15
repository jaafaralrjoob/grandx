"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Suspense } from "react";
import Link from "next/link";
import Image from "next/image";
import { PortalShell } from "@/components/portal-shell";
import type { Database } from "@/lib/database.types";
import { getSupabaseBrowserClient } from "@/lib/supabase";

type Article = Pick<Database["public"]["Tables"]["articles"]["Row"], "title" | "slug" | "cover_image" | "category" | "body" | "published_at">;

function NewsArticleContent() {
  const { slug } = useParams<{ slug: string }>();
  const [article, setArticle] = useState<Article | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function loadArticle() {
      try {
        const { data, error: queryError } = await getSupabaseBrowserClient()
          .from("articles")
          .select("title,slug,cover_image,category,body,published_at")
          .eq("slug", slug)
          .eq("status", "published")
          .maybeSingle();
        if (queryError) throw queryError;
        if (active) setArticle(data);
      } catch (loadError) {
        if (active) setError(loadError instanceof Error ? loadError.message : "تعذر تحميل الخبر.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadArticle();
    return () => { active = false; };
  }, [slug]);

  if (loading) return <PortalShell title="الأخبار"><div className="dashboard-empty-state">جارٍ تحميل الخبر...</div></PortalShell>;
  if (error) return <PortalShell title="تعذر تحميل الخبر"><div className="dashboard-alert dashboard-alert-error" role="alert">{error}</div><Link href="/news">العودة إلى الأخبار</Link></PortalShell>;
  if (!article) return <PortalShell title="الخبر غير متاح"><p>الخبر غير موجود أو لم يُنشر بعد.</p><Link href="/news">العودة إلى الأخبار</Link></PortalShell>;

  const publishedDate = article.published_at
    ? new Intl.DateTimeFormat("ar-PS", { dateStyle: "long" }).format(new Date(article.published_at))
    : "";

  return (
    <PortalShell title="الأخبار" subtitle={<Link href="/news">العودة إلى قائمة الأخبار</Link>}>
      <article className="portal-article-detail">
        {article.cover_image && <div className="portal-article-cover"><Image src={article.cover_image} alt="" fill sizes="100vw" unoptimized /></div>}
        <span className="dashboard-kicker">{article.category}{publishedDate ? ` · ${publishedDate}` : ""}</span>
        <h1>{article.title}</h1>
        <div className="portal-article-body">{article.body}</div>
      </article>
    </PortalShell>
  );
}

export default function NewsArticlePage() {
  return <Suspense fallback={<PortalShell title="الأخبار"><div className="dashboard-empty-state">جارٍ تحميل الخبر...</div></PortalShell>}><NewsArticleContent /></Suspense>;
}
