import { v2 as cloudinary } from "cloudinary";
import { NextRequest, NextResponse } from "next/server";
import { getMe } from "@/lib/auth";

export async function POST(request: NextRequest) {
  // Configure per-request so env vars are always fresh (Vercel edge cache safe)
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });

  console.log("[upload] Cloudinary config check — cloud_name:", process.env.CLOUDINARY_CLOUD_NAME ?? "MISSING", "api_key:", process.env.CLOUDINARY_API_KEY ? "SET" : "MISSING");
  // Read token from httpOnly cookie or Authorization header
  const cookieToken = request.cookies.get("token")?.value;
  const authHeader = request.headers.get("Authorization");
  const headerToken = authHeader?.startsWith("Bearer ") ? authHeader.slice(7) : null;
  const token = cookieToken ?? headerToken;

  if (!token) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let user;
  try {
    user = await getMe(token);
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (user.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const formData = await request.formData();
  const file = formData.get("file");

  if (!file || !(file instanceof File)) {
    return NextResponse.json({ error: "No file provided" }, { status: 400 });
  }

  if (!file.type.startsWith("image/")) {
    return NextResponse.json({ error: "File must be an image" }, { status: 400 });
  }

  if (file.size > 5 * 1024 * 1024) {
    return NextResponse.json({ error: "File size must not exceed 5MB" }, { status: 400 });
  }

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  try {
    const result = await new Promise<{ secure_url: string }>((resolve, reject) => {
      cloudinary.uploader.upload_stream(
        { folder: "products", resource_type: "image" },
        (error, result) => {
          if (error || !result) {
            console.error("[upload] Cloudinary error:", error);
            return reject(error ?? new Error("Upload failed"));
          }
          resolve(result as { secure_url: string });
        },
      ).end(buffer);
    });

    return NextResponse.json({ url: result.secure_url });
  } catch (err) {
    console.error("[upload] Upload failed:", err);
    const message = err instanceof Error ? err.message : "Upload to Cloudinary failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
