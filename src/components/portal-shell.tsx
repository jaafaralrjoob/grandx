import Link from "next/link";
import type { ReactNode } from "react";

export function PortalShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: ReactNode;
  children: ReactNode;
}) {
  return (
    <main className="dashboard-page portal-site-page" dir="rtl">
      <header className="dashboard-topbar portal-topbar">
        <Link className="dashboard-brand" href="/" aria-label="GrandX الرئيسية">
          <span>G<span>X</span></span><b>GRAND<span>X</span></b>
        </Link>
        <nav className="dashboard-topnav" aria-label="التنقل">
          <Link className="dashboard-nav-link" href="/tournaments">البطولات</Link>
          <Link className="dashboard-nav-link" href="/teams">الفرق</Link>
          <Link className="dashboard-nav-link" href="/players">اللاعبون</Link>
          <Link className="dashboard-nav-link" href="/news">الأخبار</Link>
        </nav>
        <Link className="portal-account-link" href="/dashboard">حساب اللاعب <span>↖</span></Link>
      </header>
      <div className="dashboard-container portal-container">
        <div className="dashboard-breadcrumb"><Link href="/">جراند إكس</Link><span aria-hidden="true">/</span><strong>{title}</strong></div>
        <section className="portal-page-heading">
          <div><span className="portal-page-overline">GRANDX <i /> مجتمع الألعاب الفلسطيني</span><h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div>
          <span className="portal-page-index" aria-hidden="true">GX <small>PALESTINE</small></span>
        </section>
        <div className="portal-content">{children}</div>
        <footer className="portal-footer">
          <Link className="portal-footer-brand" href="/">GRAND<span>X</span></Link>
          <span>منصة الألعاب والرياضات الإلكترونية في فلسطين</span>
          <Link href="/terms">الشروط</Link>
          <Link href="/privacy">الخصوصية</Link>
        </footer>
      </div>
    </main>
  );
}
