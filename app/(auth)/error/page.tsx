import Link from "next/link";

export default function Page() {
  return (
    <div className="au-actions">
      <Link className="au-link-button" href="/forgot-password">Request a new link</Link>
      <Link className="au-link-button au-link-button-ghost" href="/login">Back to sign in</Link>
    </div>
  );
}
