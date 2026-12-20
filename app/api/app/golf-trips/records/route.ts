import { tripRecordsResponse } from "@/lib/platform/tripRecordsServer";

/** Trip Archive → Records: ?series=<key>&year=<yyyy> (none = every year). Signed-in members only, their own trips only. */
export const GET = (request: Request) => tripRecordsResponse(request);
