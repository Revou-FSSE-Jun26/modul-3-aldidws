import { NextRequest, NextResponse } from "next/server";
import { getMe } from "@/lib/auth";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "https://revo-otoshop.onrender.com";

export async function POST(request: NextRequest) {
  // Read token from HttpOnly cookie or Authorization header
  const cookieToken = request.cookies.get("token")?.value;
  const authHeader = request.headers.get("Authorization");
  const headerToken = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;
  const token = cookieToken || headerToken;

  if (!token) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Verify token and admin role
  let user;
  try {
    user = await getMe(token);
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (user.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  // Forward the multipart form data to the backend
  const formData = await request.formData();

  // Backend expects field name "image"
  const file = formData.get("file");
  if (!file || !(file instanceof File)) {
    return NextResponse.json({ error: "No file provided" }, { status: 400 });
  }

  const backendForm = new FormData();
  backendForm.append("image", file);

  let res: Response;
  try {
    res = await fetch(`${API_BASE_URL}/upload/product-image`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: backendForm,
    });
  } catch {
    return NextResponse.json({ error: "Unable to reach upload server" }, { status: 502 });
  }

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    console.error("[upload] Backend error:", res.status, text);
    return NextResponse.json(
      { error: `Upload failed with status ${res.status}` },
      { status: res.status },
    );
  }

  const data = await res.json() as { url?: string; secure_url?: string; public_id?: string };
  const url = data.url ?? data.secure_url;

  if (!url) {
    return NextResponse.json({ error: "No URL returned from upload server" }, { status: 502 });
  }

  return NextResponse.json({ url, public_id: data.public_id });
}
