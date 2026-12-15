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
    <main className="dashboard-page" dir="rtl">
      <header className="dashboard-topbar">
        <Link className="dashboard-brand" href="/" aria-label="GrandX الرئيسية">
          <span>G<span>X</span></span><b>GRAND<span>X</span></b>
        </Link>
        <nav className="dashboard-topnav" aria-label="التنقل">
          <Link className="dashboard-nav-link" href="/tournaments">البطولات</Link>
          <Link className="dashboard-nav-link" href="/teams">الفرق</Link>
          <Link className="dashboard-nav-link" href="/players">اللاعبون</Link>
          <Link className="dashboard-nav-link" href="/news">الأخبار</Link>
        </nav>
        <Link className="dashboard-nav-link" href="/dashboard">لوحة اللاعب</Link>
      </header>
      <div className="dashboard-container">
        <div className="dashboard-breadcrumb"><Link href="/">جراند إكس</Link><span aria-hidden="true">/</span><strong>{title}</strong></div>
        <section className="dashboard-panel portal-panel">
          <div className="dashboard-panel-heading">
            <div><span className="dashboard-kicker">GrandX · المجتمع</span><h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div>
          </div>
          <div className="portal-content">{children}</div>
        </section>
      </div>
    </main>
  );
}
