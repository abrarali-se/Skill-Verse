export default function Home() {
  return (
    <main
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "2rem",
        textAlign: "center",
        background:
          "linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #334155 100%)",
        color: "#f8fafc",
      }}
    >
      <h1
        style={{
          fontSize: "clamp(2rem, 6vw, 4rem)",
          fontWeight: 800,
          marginBottom: "1rem",
          letterSpacing: "-0.02em",
        }}
      >
        Welcome to Skill-Verse
      </h1>
      <p
        style={{
          fontSize: "clamp(1rem, 2vw, 1.25rem)",
          color: "#cbd5e1",
          maxWidth: "600px",
          lineHeight: 1.6,
          marginBottom: "2rem",
        }}
      >
        A Unified Learning Ecosystem for IT/CS Graduates.
        <br />
        The journey begins soon — stay tuned.
      </p>
      <div
        style={{
          padding: "0.5rem 1.25rem",
          border: "1px solid #475569",
          borderRadius: "9999px",
          fontSize: "0.875rem",
          color: "#94a3b8",
          backgroundColor: "rgba(15, 23, 42, 0.4)",
        }}
      >
        🚧 Under Development · FYP 2026-27
      </div>
    </main>
  );
}