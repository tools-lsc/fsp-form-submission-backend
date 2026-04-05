"use client";

import dynamic from "next/dynamic";

const SwaggerUI = dynamic(() => import("swagger-ui-react"), {
  ssr: false,
  loading: () => <p style={{ padding: "1.5rem" }}>Loading API docs…</p>,
});

import "swagger-ui-react/swagger-ui.css";

export default function SwaggerUiClient() {
  return <SwaggerUI url="/api/openapi" />;
}
