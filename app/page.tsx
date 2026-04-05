import Link from "next/link";

export default function Home() {
  return (
    <main>
      <h1>Form submission API</h1>
      <p>
        POST to <code>/api/submit?formTag=your-form-id</code> with a JSON body. See{" "}
        <code>.env.example</code> for environment variables.
      </p>
      <p>
        <Link href="/docs">Open Swagger UI →</Link>
      </p>
    </main>
  );
}
