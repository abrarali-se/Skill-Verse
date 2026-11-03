import { Suspense } from "react";
import { AuthLayoutClient } from "./_components/auth-layout";
import "./auth.css";

function AuthFallback() {
  return (
    <div className="au-shell">
      <div className="au-story" />
      <main className="au-main">
        <div className="au-page au-fallback" aria-hidden="true">
          <span className="sv-skeleton" />
          <span className="sv-skeleton" />
          <span className="sv-skeleton" />
          <span className="sv-skeleton" />
        </div>
      </main>
    </div>
  );
}

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<AuthFallback />}>
      <AuthLayoutClient>{children}</AuthLayoutClient>
    </Suspense>
  );
}
