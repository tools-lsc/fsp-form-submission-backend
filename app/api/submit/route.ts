import { NextRequest, NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import getMongoClient from "@/lib/mongodb";

const COLLECTION = process.env.MONGODB_COLLECTION ?? "form_submissions";

function corsHeaders(request: NextRequest): Record<string, string> {
  const origin = request.headers.get("origin") ?? "";
  const allowed = process.env.ALLOWED_ORIGINS?.split(",")
    .map((o) => o.trim())
    .filter(Boolean);

  let allowOrigin = "*";
  if (allowed?.length) {
    allowOrigin = allowed.includes(origin) ? origin : "null";
  }

  return {
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Max-Age": "86400",
  };
}

function parseFormTag(request: NextRequest): string | null {
  const q = request.nextUrl.searchParams;
  const raw = (q.get("formTag") ?? q.get("tag") ?? "").trim();
  if (raw.length < 1 || raw.length > 200) return null;
  if (/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(raw)) return null;
  return raw;
}

function jsonWithCors(
  request: NextRequest,
  body: unknown,
  init?: { status?: number }
) {
  return NextResponse.json(body, {
    status: init?.status,
    headers: corsHeaders(request),
  });
}

export async function OPTIONS(request: NextRequest) {
  return new NextResponse(null, { status: 204, headers: corsHeaders(request) });
}

export async function POST(request: NextRequest) {
  const formTag = parseFormTag(request);
  if (!formTag) {
    return jsonWithCors(
      request,
      {
        error:
          "Missing or invalid form tag. Add ?formTag=your-form-id (or ?tag=) to the request URL.",
      },
      { status: 400 }
    );
  }

  const secret = process.env.SUBMIT_SECRET;
  if (secret) {
    const sent = request.headers.get("authorization");
    const expected = `Bearer ${secret}`;
    if (sent !== expected) {
      return jsonWithCors(request, { error: "Unauthorized" }, { status: 401 });
    }
  }

  let data: unknown;
  const contentType = request.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    try {
      data = await request.json();
    } catch {
      return jsonWithCors(request, { error: "Invalid JSON body" }, { status: 400 });
    }
  } else if (contentType.includes("application/x-www-form-urlencoded")) {
    const form = await request.formData();
    data = Object.fromEntries(form.entries());
  } else if (contentType.includes("multipart/form-data")) {
    const form = await request.formData();
    const obj: Record<string, unknown> = {};
    for (const [key, value] of form.entries()) {
      const cur = obj[key];
      if (cur === undefined) {
        obj[key] = value instanceof File ? await fileToPayload(value) : value;
      } else if (Array.isArray(cur)) {
        cur.push(value instanceof File ? await fileToPayload(value) : value);
      } else {
        const prev = cur;
        obj[key] = [
          prev,
          value instanceof File ? await fileToPayload(value) : value,
        ];
      }
    }
    data = obj;
  } else {
    return jsonWithCors(
      request,
      {
        error:
          "Unsupported Content-Type. Use application/json, application/x-www-form-urlencoded, or multipart/form-data.",
      },
      { status: 415 }
    );
  }

  if (data === null || typeof data !== "object" || Array.isArray(data)) {
    return jsonWithCors(
      request,
      { error: "Body must be a JSON object (or form fields as key/value)." },
      { status: 400 }
    );
  }

  let client;
  try {
    client = await getMongoClient();
  } catch (e) {
    const message = e instanceof Error ? e.message : "Database unavailable";
    return jsonWithCors(request, { error: message }, { status: 503 });
  }
  const dbName = process.env.MONGODB_DB;
  const db = dbName ? client.db(dbName) : client.db();
  const result = await db.collection(COLLECTION).insertOne({
    formTag,
    data: data as Record<string, unknown>,
    submittedAt: new Date(),
    meta: {
      userAgent: request.headers.get("user-agent") ?? undefined,
    },
  });

  return jsonWithCors(request, {
    ok: true,
    id: result.insertedId instanceof ObjectId ? result.insertedId.toHexString() : String(result.insertedId),
  });
}

async function fileToPayload(file: File) {
  const buf = Buffer.from(await file.arrayBuffer());
  const max = Number(process.env.MAX_UPLOAD_BYTES ?? 2_000_000);
  if (buf.length > max) {
    return { _error: "file_too_large", name: file.name, type: file.type };
  }
  return {
    _file: true,
    name: file.name,
    type: file.type,
    size: file.size,
    base64: buf.toString("base64"),
  };
}
