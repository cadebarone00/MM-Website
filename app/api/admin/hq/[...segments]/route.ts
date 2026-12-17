import { requirePlatformAdmin } from '@/lib/portal/requirePlatformAdmin';
import { createSupabaseServiceRoleClient } from '@/lib/supabase/server';
import { HqData } from '@/lib/hq/apiData';
import { handleHqApi } from '@/lib/hq/apiHandler';

export const dynamic = 'force-dynamic';
type Context = { params: Promise<{ segments: string[] }> };
async function dispatch(request: Request, context: Context) {
  const { segments } = await context.params;
  return handleHqApi(request,segments,{
    authorize: async () => {
      const check = await requirePlatformAdmin();
      if (check.status !== 'ok') return check;
      const { data, error } = await createSupabaseServiceRoleClient().from('profiles').select('id').eq('id',check.userId).eq('platform_role','admin').is('deleted_at',null).maybeSingle();
      if (error) throw error;
      return data ? check : {status:'forbidden'};
    },
    data: () => new HqData(createSupabaseServiceRoleClient()),
  });
}
export const GET = dispatch;
export const POST = dispatch;
export const PATCH = dispatch;
export const PUT = dispatch;
