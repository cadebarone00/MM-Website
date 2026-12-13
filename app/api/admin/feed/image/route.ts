import { NextResponse } from "next/server";
import { requirePlatformAdmin } from "@/lib/portal/requirePlatformAdmin";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";

/** Platform-admin artwork upload. Storage is public because the signed-in app loads images by URL. */
export async function POST(request: Request) {
  const check = await requirePlatformAdmin();
  if (check.status !== "ok") return NextResponse.json({ ok: false, error: "Platform admins only." }, { status: check.status === "signed-out" ? 401 : 403 });
  const length = Number(request.headers.get("content-length"));
  if (length > 5 * 1024 * 1024 + 65536) return NextResponse.json({ ok: false, error: "Use an image under 5 MB." }, { status: 413 });
  const data = await request.formData().catch(() => null);
  const file = data?.get("file");
  if (!(file instanceof File) || file.size === 0 || file.size > 5 * 1024 * 1024) return NextResponse.json({ ok: false, error: "Choose an image under 5 MB." }, { status: 400 });
  const bytes = new Uint8Array(await file.arrayBuffer());
  const jpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  const png = [137, 80, 78, 71, 13, 10, 26, 10].every((v, i) => bytes[i] === v);
  const webp = String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP";
  const type = jpeg ? ["jpg", "image/jpeg"] : png ? ["png", "image/png"] : webp ? ["webp", "image/webp"] : null;
  if (!type) return NextResponse.json({ ok: false, error: "Use a JPG, PNG or WebP image." }, { status: 400 });
  const db = createSupabaseServiceRoleClient();
  const path = `${crypto.randomUUID()}.${type[0]}`;
  const result = await db.storage.from("feed-artwork").upload(path, bytes, { contentType: type[1], upsert: false });
  if (result.error) return NextResponse.json({ ok: false, error: "Couldn't upload. Check that the feed artwork storage is set up." }, { status: 500 });
  const { data: url } = db.storage.from("feed-artwork").getPublicUrl(path);
  return NextResponse.json({ ok: true, url: url.publicUrl }, { headers: { "Cache-Control": "no-store" } });
}
