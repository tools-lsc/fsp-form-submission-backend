import Link from "next/link";
import SwaggerUiClient from "./swagger-ui";

export default function DocsPage() {
  return (
    <div style={{ minHeight: "100vh" }}>
      <header
        style={{
          padding: "0.75rem 1rem",
          borderBottom: "1px solid #e5e5e5",
          fontFamily: "system-ui",
        }}
      >
        <Link href="/" style={{ color: "#2563eb" }}>
          ← Home
        </Link>
      </header>
      <SwaggerUiClient />
    </div>
  );
}
