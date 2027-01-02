import { momentumHeadline, momentumSubheading } from '@/lib/platform/momentumCopy';
import type { MomentumEvent } from '@/lib/platform/tripPush';
import { getGolfTrip } from '@/lib/platform/golfTripsServer';
import { createSupabaseServiceRoleClient } from '@/lib/supabase/server';
import { mergeSharedBall, type FeedRow } from '@/lib/platform/momentumMerge';
export async function GET(_request: Request,{params}:{params:Promise<{tripId:string}>}) {
 const {tripId}=await params; const trip=await getGolfTrip(tripId);
 if(trip.status!=='ok') return Response.json({error:'Trip not found.'},{status:trip.status==='signed-out'?401:404});
 const db=createSupabaseServiceRoleClient();
 const {data,error}=await db.from('trip_momentum_events')
  .select('id,kind,title,detail,round_number,created_at,cause,subject_name,result_label,source_key').eq('golf_trip_id',tripId).is('withdrawn_at',null).order('created_at',{ascending:false}).order('id',{ascending:false}).limit(50);
 if(error) return Response.json({error:'Momentum is unavailable. Try again shortly.'},{status:503});
 // A shared ball is saved for every partner: one line per shot, named for the pair (owner 2027-01-02). A database
 // without ball_format (golf_trip_shared_ball.sql not run) has no shared-ball rounds.
 const balls=await db.from('golf_trip_rounds').select('round_number').eq('golf_trip_id',tripId).not('ball_format','is',null);
 const ballRounds=new Set(balls.error?[]:((balls.data??[]) as {round_number:number}[]).map(r=>r.round_number));
 const rows=mergeSharedBall(data as FeedRow[],ballRounds).map(({source_key:_key,...e})=>e as MomentumEvent);
 return Response.json({events:rows.map(e => e.cause ? { ...e, title: momentumHeadline(e.cause), detail: momentumSubheading(e.cause,e.subject_name ?? "A golfer",e.result_label ?? undefined) } : e)},{headers:{'Cache-Control':'private, no-store'}});
}
