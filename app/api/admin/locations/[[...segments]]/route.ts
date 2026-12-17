import { NextResponse } from "next/server";
import { photoInputFromJson, cleanTags } from "@/lib/platform/locations";
import { addCommonsPhoto, addUploadedPhoto, deletePhoto, getLocation, listLocations, saveCourses, updateLocation, updatePhoto, type Result } from "@/lib/platform/locationsServer";
import { requirePlatformAdmin } from "@/lib/portal/requirePlatformAdmin";

/**
 * HQ → Courses → Locations API (spec "Balata Locations library", Phase 1; platform admins only):
 *   GET    /api/admin/locations                      every place + counts
 *   GET    /api/admin/locations/<slug>               one place: overview, photos (with labels), courses
 *   PUT    /api/admin/locations/<slug>               overview + On/Off
 *   PUT    /api/admin/locations/<slug>/courses       ranked course list
 *   POST   /api/admin/locations/<slug>/photos        upload (multipart: file + details)
 *   POST   /api/admin/locations/<slug>/photos/link   { url, tags } from Wikimedia Commons
 *   PUT    /api/admin/locations/<slug>/photos/<id>   status / schedule / credit / tags / cover
 *   DELETE /api/admin/locations/<slug>/photos/<id>
 */
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const NO_STORE = { "Cache-Control": "no-store" };
const json = (body: Record<string, unknown>, status = 200) => NextResponse.json(body, { status, headers: NO_STORE });
const send = <T,>(r: Result<T>, body: (v: T) => Record<string, unknown>) => (r.ok ? json({ ok: true, ...body(r.value) }) : json({ ok: false, error: r.error }, r.status));
const SLUG = /^[a-z0-9-]{1,60}$/;
const ID = /^[0-9a-f-]{36}$/;

type Context = { params: Promise<{ segments?: string[] }> };
async function dispatch(request: Request, context: Context) {
  const check = await requirePlatformAdmin();
  if (check.status === "signed-out") return json({ ok: false, error: "Log in first." }, 401);
  if (check.status === "forbidden") return json({ ok: false, error: "Admins only." }, 403);
  const [slug, part, id, extra] = (await context.params).segments ?? [];
  const method = request.method;
  if (!slug) return method === "GET" ? send(await listLocations(), (v) => v) : json({ ok: false, error: "Not found." }, 404);
  if (!SLUG.test(slug) || extra) return json({ ok: false, error: "Not found." }, 404);
  const body = async () => (await request.json().catch(() => ({}))) as Record<string, unknown>;

  if (!part) {
    if (method === "GET") return send(await getLocation(slug), (v) => v);
    if (method === "PUT") return send(await updateLocation(slug, await body()), () => ({}));
  }
  if (part === "courses" && !id && method === "PUT") return send(await saveCourses(slug, (await body()).courses), () => ({}));
  if (part === "photos") {
    if (!id && method === "POST") {
      const form = await request.formData().catch(() => null);
      const file = form?.get("file");
      if (!form || !(file instanceof File)) return json({ ok: false, error: "Pick a photo first." }, 400);
      const details = photoInputFromJson({ credit: form.get("credit"), license: form.get("license"), source: form.get("source"), status: form.get("status"),
        scheduledAt: form.get("scheduledAt"), tags: String(form.get("tags") ?? ""), courseName: form.get("courseName") });
      if (!details.ok) return json({ ok: false, error: details.error }, 400);
      return send(await addUploadedPhoto(slug, Buffer.from(await file.arrayBuffer()), details.value, check.userId), (v) => v);
    }
    if (id === "link" && method === "POST") {
      const b = await body();
      return send(await addCommonsPhoto(slug, String(b.url ?? ""), cleanTags(b.tags), check.userId), (v) => v);
    }
    if (id && ID.test(id) && method === "PUT") return send(await updatePhoto(slug, id, await body()), () => ({}));
    if (id && ID.test(id) && method === "DELETE") return send(await deletePhoto(slug, id), () => ({}));
  }
  return json({ ok: false, error: "Not found." }, 404);
}

export const GET = dispatch;
export const POST = dispatch;
export const PUT = dispatch;
export const DELETE = dispatch;
