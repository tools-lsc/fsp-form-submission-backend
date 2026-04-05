export function getOpenApiSpec() {
  return {
    openapi: "3.0.3",
    servers: [{ url: "/", description: "Current deployment" }],
    info: {
      title: "FSP Form Submission API",
      version: "1.0.0",
      description:
        "Accepts dynamic form payloads from landing pages. Identify the form with the **formTag** (or **tag**) query parameter. Body must be a JSON object (arbitrary keys).",
    },
    tags: [{ name: "Submissions", description: "Store form responses" }],
    paths: {
      "/api/submit": {
        options: {
          tags: ["Submissions"],
          summary: "CORS preflight",
          responses: { "204": { description: "No content" } },
        },
        post: {
          tags: ["Submissions"],
          summary: "Submit a form",
          description:
            "Stores one document with `formTag`, `data` (your fields), `submittedAt`, and optional `meta.userAgent`. Supports JSON, URL-encoded, or multipart bodies.",
          parameters: [
            {
              name: "formTag",
              in: "query",
              required: false,
              schema: { type: "string", example: "landing-contact" },
              description: "Form identifier (preferred). Either **formTag** or **tag** is required.",
            },
            {
              name: "tag",
              in: "query",
              required: false,
              schema: { type: "string", example: "newsletter-footer" },
              description: "Alias for **formTag**.",
            },
            {
              name: "Authorization",
              in: "header",
              required: false,
              schema: { type: "string", example: "Bearer your-secret" },
              description: "Required only if `SUBMIT_SECRET` is set on the server (`Bearer <same value>`).",
            },
          ],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  additionalProperties: true,
                  example: {
                    email: "user@example.com",
                    message: "Hello",
                    consent: true,
                  },
                },
              },
              "application/x-www-form-urlencoded": {
                schema: {
                  type: "object",
                  additionalProperties: { type: "string" },
                },
              },
              "multipart/form-data": {
                schema: {
                  type: "object",
                  additionalProperties: true,
                },
              },
            },
          },
          responses: {
            "200": {
              description: "Stored",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: {
                      ok: { type: "boolean", example: true },
                      id: {
                        type: "string",
                        description: "Inserted document id (hex)",
                      },
                    },
                  },
                },
              },
            },
            "400": {
              description: "Bad request (missing tag, invalid JSON, or body not an object)",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: { error: { type: "string" } },
                  },
                },
              },
            },
            "401": { description: "Missing or wrong Bearer token when SUBMIT_SECRET is set" },
            "415": { description: "Unsupported Content-Type" },
            "503": { description: "Database not configured or connection failed" },
          },
        },
      },
    },
  };
}
