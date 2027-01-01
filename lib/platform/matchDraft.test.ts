import { test } from "node:test";
import assert from "node:assert/strict";
import { homeMatchSelection, generateMatchDraft, matchDraftPlayerId, matchDraftRounds, placeMatchDraftPlayer, responseDraftTurn, type MatchDraftPlayer, type MatchDraftRound } from "./matchDraft";
const players: MatchDraftPlayer[] = ["A","B"].flatMap(team => Array.from({length:4},(_,index)=>({id:team+index,name:team+index,team:team as "A"|"B"})));
const round: MatchDraftRound = {key:"0-0",number:1,course:"Course",format:"Fourball",perSide:2,matches:2,type:"Response",when:"Date not set"};
test("Response fills each group before its opposition and alternates opening team",()=>{
 let picks: ReturnType<typeof placeMatchDraftPlayer> = [];
 const expected = ["A","A","B","B","B","B","A","A"];
 for(const team of expected){const turn=responseDraftTurn(round,picks)!;assert.equal(turn.team,team);const player=players.find(p=>p.team===team&&!picks.some(item=>item.player===matchDraftPlayerId(p)))!;picks=placeMatchDraftPlayer(round,players,picks,matchDraftPlayerId(player),turn.match,turn.team,turn.slot);}
 assert.equal(responseDraftTurn(round,picks),null);assert.equal(new Set(picks.map(p=>p.player)).size,8);
});
test("placements reject wrong-team players, capacity overflow and locked rounds",()=>{
 assert.deepEqual(placeMatchDraftPlayer(round,players,[],"A0",0,"B",0),[]);
 assert.deepEqual(placeMatchDraftPlayer(round,players,[],"A0",2,"A",0),[]);
 assert.deepEqual(placeMatchDraftPlayer(round,players,[],"A0",0,"A",2),[]);
 assert.deepEqual(placeMatchDraftPlayer({...round,locked:true},players,[],"A0",0,"A",0),[]);
});
test("Ranks pairs corresponding ranked groups without changing source roster",()=>{
 const ranks=["A3","A2","A1","A0","B1","B0","B3","B2"];
 const groups=generateMatchDraft(round,players,"Ranks",ranks);
 assert.deepEqual(groups.filter(p=>p.match===0&&p.team==="A").map(p=>p.player),["A3","A2"]);
 assert.deepEqual(groups.filter(p=>p.match===0&&p.team==="B").map(p=>p.player),["B1","B0"]);
 assert.equal(players[0].id,"A0");assert.equal(groups.length,8);
});
test("Randomized fills all slots once per team and rejects an insufficient roster",()=>{
 const groups=generateMatchDraft(round,players,"Randomized",[],()=>0);
 assert.equal(groups.length,8);assert.equal(new Set(groups.map(p=>p.player)).size,8);
 assert.deepEqual(groups.filter(p=>p.team==="A").map(p=>p.player),["A1","A2","A3","A0"]);
 assert.throws(()=>generateMatchDraft(round,players.slice(0,7),"Randomized",[],()=>.5),/needs/);
 assert.throws(()=>generateMatchDraft({...round,locked:true},players,"Ranks",[]),/already started/);
});
test("round schedules use per-round date overrides, configured format, disabled rounds and global method",()=>{
 // Owner 2026-12-31: a round's groups decide its matches, so each round here has its two groups.
 const setup={teeTimes:{"0-0":["",""],"0-1":["08:00","08:10"]},roundsPerDay:{0:2,1:1},allRoundsMatch:{method:"Match Draft",draftType:"Ranks",date:"2027-04-20",time:"18:00"},matchSelections:{"0-1":{date:"2027-04-21",time:"19:00",method:"Manual"}},compRounds:{"1-0":false},compFormats:{"0-1":{players:8,format:"Fourball",matchType:"Match Play",nassau:false,pointsPerMatch:1,scoring:"Gross"}}};
 const rounds=[1,2,3].map((number,index)=>({number,date:index<2?"2027-04-22":"2027-04-23",course:"Course",format:"Singles"}));
 const result=matchDraftRounds(setup,rounds,8,1);
 assert.equal(result.length,2);assert.equal(result[0].locked,true);assert.equal(result[1].key,"0-1");assert.equal(result[1].date,"2027-04-21");assert.equal(result[1].type,"Ranks");assert.equal(result[1].perSide,2);assert.equal(result[1].matches,2);
 // Owner 2026-12-16: a round with no method (0-0 here) gets the default match draft; old Manual (0-1) still doesn't open.
 assert.deepEqual(matchDraftRounds({...setup,matchPerRound:true},rounds,8).map(r=>[r.key,r.type,r.box]),[["0-0","Response","r0-0"]]);
});

test("match cards need a course and a configured format", () => {
 const setup = { allRoundsMatch: { method: "Match Draft" } };
 assert.equal(matchDraftRounds(setup, [{ number: 1, date: "2027-04-22", course: "Course" }], 8).length, 0);
 assert.equal(matchDraftRounds(setup, [{ number: 1, date: "2027-04-22", course: "Course TBD", format: "Singles" }], 8).length, 0);
 assert.equal(matchDraftRounds(setup, [{ number: 1, date: "2027-04-22", course: "Course", format: "Singles" }], 8).length, 1);
});

test("stroke-play head-to-head rounds get a match selection; Counting Scores gets groups; a round with no groups asks for them; individual rounds get none", () => {
 const round = { number: 1, date: "2027-04-22", course: "Course", format: "Scramble" };
 const comp = { players: 8, format: "Scramble", matchType: "Stroke Play", nassau: false, pointsPerMatch: 1, scoring: "Gross" };
 const setup = { teeTimes: { "0-0": ["", ""] }, allRoundsMatch: { method: "Match Draft" }, compFormats: { "0-0": comp } };
 // Owner 2026-12-16: any team vs format has a match selection, Stroke Play too.
 assert.equal(matchDraftRounds(setup, [round], 8).length, 1);
 assert.equal(matchDraftRounds({ ...setup, compFormats: { "0-0": { ...comp, format: "Singles" } } }, [round], 8)[0]?.matches, 4);
 // Group pairings (owner 2026-12-16): Counting Scores gets tee groups of 2 + 2, Random unless set.
 const counting = matchDraftRounds({ ...setup, compFormats: { "0-0": { ...comp, format: "Counting Scores" } } }, [round], 8)[0];
 assert.deepEqual([counting?.groups, counting?.matches, counting?.perSide, counting?.type], [true, 2, 2, "Randomized"]);
 assert.equal(matchDraftRounds({ ...setup, roundGroups: { "0-0": "Players" }, compFormats: { "0-0": { ...comp, format: "Counting Scores" } } }, [round], 8)[0]?.type, "Players");
 // Owner 2026-12-31: no groups = no matches to select yet (never a guess from the player count); the round still shows.
 assert.deepEqual(matchDraftRounds({ ...setup, teeTimes: {} }, [round], 8).map(r => [r.matches, r.needsGroups]), [[0, true]]);
 // Only real play locks it, and the organizer's "Unlock to edit" opens it again.
 assert.deepEqual([0, 1].map(played => matchDraftRounds(setup, [round], 8, played)[0].locked), [false, true]);
 assert.equal(matchDraftRounds({ ...setup, unlockedRounds: { "0-0": true } }, [round], 8, 1)[0].locked, false);
 assert.deepEqual(matchDraftRounds({ allRoundsMatch: { method: "Match Draft" } }, [{ ...round, format: "Stroke Play" }], 8), []);
});

test("Home advances after confirmation and retains the latest completed selection", () => {
 const first = {...round, date:"2026-11-20", locked:false}; const second = {...round,key:"1-0",number:2,date:"2026-11-21",locked:false};
 assert.equal(homeMatchSelection([second,first])?.key,first.key);
 assert.equal(homeMatchSelection([second,{...first,locked:true}])?.key,second.key);
 assert.equal(homeMatchSelection([{...second,locked:true},{...first,locked:true}])?.key,second.key);
 assert.equal(homeMatchSelection([]),undefined);
});

test("tee times set match slots by format independently of the trip player total", () => {
 const source = [{ number: 1, date: "2027-04-22", course: "Course" }];
 const setup = { playerTotal: 16, teeTimes: { "0-0": ["08:00", "08:10", "08:20"] }, allRoundsMatch: { method: "Match Draft", draftType: "Response" } };
 for (const [format, matches, perSide] of [["Singles", 6, 1], ["Fourball", 3, 2], ["Alternate Shot", 3, 2]] as const) {
  const result = matchDraftRounds({ ...setup, compFormats: { "0-0": { players: 16, format, matchType: "Match Play", nassau: false, pointsPerMatch: 1, scoring: "Gross" } } }, source, 16);
  assert.equal(result[0].matches, matches); assert.equal(result[0].perSide, perSide);
  assert.equal(result[0].matches * result[0].perSide, 6);
 }
});

test("boxes: a box's rounds carry the box id, who goes first, and Manual rounds open the room", () => {
 const rounds=[1,2,3].map((number,index)=>({number,date:`2027-04-2${index}`,course:"Course",format:"Singles"}));
 const boxes=[{id:"b1",method:"Match Draft",draftType:"Response",firstTeam:1,rounds:["0-0","1-0"],date:"2027-04-19",time:"18:00"},{id:"b2",method:"Manual",draftType:null,rounds:["2-0"],date:"",time:""}];
 const result=matchDraftRounds({matchSelectionBoxes:boxes},rounds,8);
 assert.deepEqual(result.map(r=>[r.key,r.type,r.box,r.firstTeam]),[["0-0","Response","b1",1],["1-0","Response","b1",1],["2-0","Manual","b2",0]]);
 assert.equal(result[0].date,"2027-04-19");
 // Old settings: Manual rounds still don't open the room.
 // Old settings: Manual rounds still don't open the room; the other rounds get the default match draft (owner 2026-12-16).
 assert.deepEqual(matchDraftRounds({matchPerRound:true,matchSelections:{"0-0":{method:"Manual",date:"",time:""}}},rounds,8).map(r=>r.box),["r1-0","r2-0"]);
});

test("matchDraftRounds: a team trip's round with no saved format is Singles match play (Home countdown)", () => {
  const setup = { localCompetitionType: { team: "2 Teams", individual: "Stroke Play" }, matchSelectionBoxes: [{ id: "b1", method: "Match Draft", draftType: "Response", rounds: ["0-0"], date: "2026-12-20", time: "19:00" }] };
  const out = matchDraftRounds(setup, [{ number: 1, date: "2026-12-21", course: "Pines", format: "Stroke Play" }], 12);
  assert.equal(out.length, 1);
  assert.equal(out[0].format, "Singles");
  assert.equal(out[0].time, "19:00");
  assert.equal(matchDraftRounds({ ...setup, localCompetitionType: { team: null, individual: "Stroke Play" } }, [{ number: 1, date: "2026-12-21", course: "Pines", format: "Stroke Play" }], 12).length, 0);
});
test("team won on strokes: no round has a match selection (owner 2026-12-16)",()=>{
 const setup={localCompetitionType:{team:"2 Teams"}};
 const rounds=[1,2].map(number=>({number,date:"2027-04-22",course:"Course",format:"Singles"}));
 assert.equal(matchDraftRounds(setup,rounds,8).length,2);
 assert.deepEqual(matchDraftRounds({...setup,teamWinBy:"strokes"},rounds,8),[]);
 assert.deepEqual(matchDraftRounds({...setup,teamWinBy:"counting"},rounds,8),[]);
});
