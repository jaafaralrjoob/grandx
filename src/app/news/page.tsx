"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { PortalShell } from "@/components/portal-shell";
import type { Database } from "@/lib/database.types";
import { getSupabaseBrowserClient } from "@/lib/supabase";

type Article = Pick<Database["public"]["Tables"]["articles"]["Row"], "id" | "title" | "slug" | "cover_image" | "category" | "body" | "published_at">;

function publishedLabel(value: string | null): string {
  if (!value) return "منشور";
  return new Intl.DateTimeFormat("ar-PS", { dateStyle: "long" }).format(new Date(value));
}

export default function NewsDirectoryPage() {
  const [articles, setArticles] = useState<Article[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function loadArticles() {
      try {
        const { data, error: queryError } = await getSupabaseBrowserClient()
          .from("articles")
          .select("id,title,slug,cover_image,category,body,published_at")
          .eq("status", "published")
          .order("published_at", { ascending: false });
        if (queryError) throw queryError;
        if (active) setArticles(data);
      } catch (loadError) {
        if (active) setError(loadError instanceof Error ? loadError.message : "تعذر تحميل الأخبار.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadArticles();
    return () => { active = false; };
  }, []);

  return (
    <PortalShell title="الأخبار والمحتوى" subtitle="أخبار الألعاب والبطولات، مقابلات المجتمع، وإعلانات GrandX.">
      {error && <div className="dashboard-alert dashboard-alert-error" role="alert">{error}</div>}
      {loading ? <div className="dashboard-empty-state">جارٍ تحميل المحتوى...</div> : articles.length ? (
        <div className="portal-article-grid">
          {articles.map((article) => (
            <article className="portal-article-card" key={article.id}>
              <Link href={`/news/${encodeURIComponent(article.slug)}`} className="portal-article-image">
                {article.cover_image ? <Image src={article.cover_image} alt="" fill sizes="(max-width: 700px) 100vw, 33vw" unoptimized /> : <span aria-hidden="true">GX</span>}
              </Link>
              <div><span className="dashboard-kicker">{article.category} · {publishedLabel(article.published_at)}</span><h2><Link href={`/news/${encodeURIComponent(article.slug)}`}>{article.title}</Link></h2><p>{article.body.slice(0, 180)}{article.body.length > 180 ? "…" : ""}</p><Link className="dashboard-inline-link" href={`/news/${encodeURIComponent(article.slug)}`}>اقرأ المزيد</Link></div>
            </article>
          ))}
        </div>
      ) : <div className="empty-state"><strong>لا يوجد محتوى منشور حاليًا</strong><span>سيظهر المحتوى هنا بعد مراجعته ونشره من فريق GrandX.</span></div>}
    </PortalShell>
  );
}
