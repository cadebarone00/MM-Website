import { handleCourseAdminApi } from "@/lib/platform/golfGps/courseMap/adminApi";
import { courseAdminData } from "@/lib/platform/golfGps/courseMap/courseMapServer";
import { requirePlatformAdmin } from "@/lib/portal/requirePlatformAdmin";

/** The HQ Courses API (platform admins only). The routes are listed in lib/platform/golfGps/courseMap/adminApi.ts. */
export const dynamic = "force-dynamic";
// Adding a course can wait on GolfCourseAPI and OpenStreetMap.
export const maxDuration = 60;

type Context = { params: Promise<{ segments?: string[] }> };
async function dispatch(request: Request, context: Context) {
  const { segments = [] } = await context.params;
  return handleCourseAdminApi(request, segments, { authorize: requirePlatformAdmin, ...courseAdminData() });
}
export const GET = dispatch;
export const POST = dispatch;
export const PUT = dispatch;
export const DELETE = dispatch;
