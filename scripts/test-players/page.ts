/** The test players control page (one HTML file, no build step). See server.ts. */
export const PAGE = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Test Players</title>
<style>
  body { font: 15px -apple-system, system-ui, sans-serif; margin: 0; background: #0f2a1d; color: #f3ecd9; }
  main { max-width: 1100px; margin: 0 auto; padding: 16px; }
  h1 { font-size: 22px; margin: 4px 0 2px; } h2 { font-size: 17px; margin: 0 0 10px; }
  section { background: #163a28; border: 1px solid #2c5a41; border-radius: 12px; padding: 14px; margin: 14px 0; }
  input, select, button { font: inherit; border-radius: 8px; border: 1px solid #3d6e53; background: #0f2a1d; color: #f3ecd9; padding: 7px 9px; }
  button { background: #d8b45a; color: #1b1b1b; border: 0; font-weight: 600; cursor: pointer; margin: 3px 4px 3px 0; }
  button.quiet { background: #2c5a41; color: #f3ecd9; } button.danger { background: #b5473a; color: #fff; }
  .row { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
  .small { color: #b9c9bd; font-size: 13px; }
  table { border-collapse: collapse; width: 100%; } td, th { padding: 4px; text-align: center; }
  .grid { overflow-x: auto; } .grid td.cell { min-width: 30px; height: 30px; border: 1px solid #2c5a41; cursor: pointer; border-radius: 6px; }
  .grid td.cell:hover { background: #2c5a41; } .grid td.name { text-align: left; white-space: nowrap; }
  .under { color: #ff8a7a; font-weight: 700; } .over { color: #9fc1ff; }
  #log { white-space: pre-wrap; font: 13px ui-monospace, monospace; max-height: 180px; overflow: auto; }
  #editor { display: none; margin-top: 10px; }
</style></head><body><main>
<h1>Test Players</h1>
<div class="small" id="site"></div>

<section>
  <h2>Trip</h2>
  <div class="row">
    <input id="trip" placeholder="Paste the trip link or ID" size="44">
    <label>Round <input id="round" type="number" min="1" max="30" value="1" style="width:60px"></label>
    <button onclick="loadRound()">Load Round</button>
    <label class="small"><input type="checkbox" id="auto"> Refresh every 15s</label>
  </div>
</section>

<section>
  <h2>Players</h2>
  <div class="small">Handicaps set how Fill plays them and are sent when they accept an invite.</div>
  <table id="players"></table>
  <div class="row" style="margin-top:8px">
    <button class="quiet" onclick="checkInvites()">Check Invites</button>
    <button onclick="acceptAll()">Accept All Invites</button>
    <button onclick="joinAll()">Join With Trip Link</button>
  </div>
  <div id="invites" class="small"></div>
</section>

<section>
  <h2>Scoring</h2>
  <div class="row">
    <button onclick="fill(holeNo(), holeNo())">Fill Hole</button>
    <input id="hole" type="number" min="1" max="18" value="1" style="width:60px">
    <button onclick="fill(1, holeNo())">Fill Up To That Hole</button>
    <button onclick="fill(1, 18)">Fill All 18</button>
    <button class="quiet" onclick="act('attest')">Attest (Agree)</button>
    <button class="quiet" onclick="act('submit')">Submit Cards</button>
  </div>
  <div class="small">Tap any box to type that player's score. Fill only fills empty holes.</div>
  <div class="grid" id="grid"></div>
  <div id="editor" class="row">
    <b id="edWho"></b>
    <label>Score <input id="edStrokes" type="number" min="1" max="20" style="width:60px"></label>
    <label>Putts <input id="edPutts" type="number" min="0" max="10" style="width:60px"></label>
    <label>Fairway <select id="edFw"><option value="">—</option><option value="center">Hit</option><option value="left">Left</option><option value="right">Right</option></select></label>
    <label>Green <select id="edGr"><option value="">—</option><option value="center">Hit</option><option value="left">Left</option><option value="right">Right</option><option value="up">Long</option><option value="down">Short</option></select></label>
    <button onclick="saveHole()">Save</button><button class="quiet" onclick="clearHole()">Clear</button>
  </div>
</section>

<section>
  <h2>Predict</h2>
  <div class="row">
    <button class="quiet" onclick="loadBets()">Load Bets</button>
    <select id="pool" onchange="showOutcomes()" style="max-width:340px"></select>
    <select id="outcome"></select>
    <select id="bettor"></select>
    <input id="spend" type="number" min="1" value="20" style="width:80px"> coins
    <button onclick="bet()">Place Bet</button>
  </div>
</section>

<section>
  <h2>Cleanup</h2>
  <button class="danger" onclick="leave()">Take Test Players Off This Trip</button>
  <div class="small">To delete the test accounts for good: <code>npx tsx scripts/test-players/setup.ts --delete</code></div>
</section>

<section><h2>Log</h2><div id="log"></div></section>
</main>
<script>
const KEY = "__KEY__";
let players = [], pools = [], round = null, editing = null;
const $ = (id) => document.getElementById(id);
const say = (text) => { $("log").textContent = new Date().toLocaleTimeString() + "  " + text + "\\n" + $("log").textContent; };
async function call(path, body = {}) {
  const r = await fetch("/api/" + path + "?k=" + KEY, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const out = await r.json().catch(() => ({ error: "No answer" }));
  if (out.error) say("⚠ " + out.error);
  (out.problems || []).forEach((p) => say("⚠ " + p));
  return out;
}
const tripId = () => { const m = $("trip").value.match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i); return m ? m[0] : ""; };
const roundNo = () => Number($("round").value) || 1;
const holeNo = () => Math.min(18, Math.max(1, Number($("hole").value) || 1));
const needTrip = () => { if (!tripId()) { say("⚠ Paste the trip link or ID first."); return false; } return true; };

async function loadState() {
  const s = await call("state");
  $("site").textContent = "Acting on " + s.site + " · " + s.players.length + " test players";
  players = s.players;
  // Remember the trip box across reloads; empty and the test players are on one trip = that trip.
  const saved = localStorage.getItem("testTrip");
  if (!$("trip").value) $("trip").value = saved || (s.trips && s.trips.length === 1 ? s.trips[0].id : "");
  $("trip").addEventListener("change", () => localStorage.setItem("testTrip", $("trip").value));
  if ($("trip").value) localStorage.setItem("testTrip", $("trip").value);
  $("players").innerHTML = "<tr><th style='text-align:left'>Player</th><th>Handicap</th></tr>" + players.map((p) =>
    "<tr><td style='text-align:left'>" + p.name + " <span class='small'>@" + p.username + "</span></td><td><input type='number' step='0.1' value='" + p.handicap + "' style='width:70px' onchange='setHcp(" + p.number + ", this.value)'></td></tr>").join("");
  $("bettor").innerHTML = players.map((p) => "<option value='" + p.number + "'>" + p.name + "</option>").join("");
  if (!players.length) say("No test players yet: run the setup first (see README).");
}
async function setHcp(number, value) { const r = await call("handicap", { number, handicap: Number(value) }); if (r.ok) say("Handicap saved."); }
async function checkInvites() {
  const r = await call("invites");
  $("invites").innerHTML = (r.invites || []).length ? r.invites.map((i) => i.player + " → " + i.name + " <span class='small'>(" + i.eventId + ")</span>").join("<br>") : "No trip invites waiting.";
  if (!tripId() && r.invites && r.invites[0]) $("trip").value = r.invites[0].eventId;
}
async function acceptAll() {
  const r = await call("accept", { tripId: tripId() || null });
  (r.done || []).forEach((d) => say(d));
  if (r.done && !r.done.length && !(r.problems || []).length) say("No invites to accept. Paste the trip link and tap Join With Trip Link.");
}
async function joinAll() {
  const link = $("trip").value.trim();
  if (!link) { say("⚠ Paste the trip link in the Trip box first."); return; }
  const r = await call("join", { link });
  (r.done || []).forEach((d) => say(d));
  if (r.tripId) $("trip").value = r.tripId;
}
async function loadRound() {
  if (!needTrip()) return;
  round = await call("round", { tripId: tripId(), round: roundNo() });
  drawGrid();
}
function drawGrid() {
  if (!round || !round.players) return;
  if (!round.players.length) { $("grid").innerHTML = "<p class='small'>No test players in this round yet (accept the invites, then set up the round's groups).</p>"; return; }
  const pars = round.pars || [];
  let html = "<table><tr><th></th>" + Array.from({ length: 18 }, (_, i) => "<th>" + (i + 1) + "</th>").join("") + "<th>Tot</th></tr>";
  html += "<tr><td class='name small'>Par</td>" + Array.from({ length: 18 }, (_, i) => "<td class='small'>" + (pars[i] ?? "") + "</td>").join("") + "<td class='small'>" + pars.reduce((a, b) => a + b, 0) + "</td></tr>";
  for (const p of round.players) {
    let tot = 0;
    const cells = Array.from({ length: 18 }, (_, i) => {
      const h = p.holes[i + 1], s = h && h.strokes;
      if (s) tot += s;
      const cls = s && pars[i] ? (s < pars[i] ? "under" : s > pars[i] ? "over" : "") : "";
      return "<td class='cell " + cls + "' onclick='edit(" + p.number + "," + (i + 1) + ")'>" + (s || "") + "</td>";
    }).join("");
    const tag = p.submitted ? " ✓ submitted" : p.started ? "" : " · not started";
    html += "<tr><td class='name'>" + p.name + " <span class='small'>(" + p.handicap + ")" + tag + (p.attests.length ? " · attests " + p.attests.join(", ") : "") + "</span></td>" + cells + "<td><b>" + (tot || "") + "</b></td></tr>";
  }
  $("grid").innerHTML = html + "</table>";
}
function edit(number, hole) {
  const p = round.players.find((x) => x.number === number), h = p.holes[hole] || {};
  editing = { number, hole };
  $("edWho").textContent = p.name + " · hole " + hole;
  $("edStrokes").value = h.strokes ?? ""; $("edPutts").value = h.putts ?? "";
  $("edFw").value = h.fairway ?? ""; $("edGr").value = h.green ?? "";
  $("editor").style.display = "flex"; $("edStrokes").focus();
}
async function saveHole(clear) {
  if (!editing) return;
  const r = await call("hole", { tripId: tripId(), round: roundNo(), number: editing.number, hole: editing.hole,
    strokes: clear ? null : $("edStrokes").value, putts: clear ? "" : $("edPutts").value, fairway: clear ? null : $("edFw").value, green: clear ? null : $("edGr").value });
  if (r.ok) { say("Saved hole " + editing.hole + "."); $("editor").style.display = "none"; editing = null; loadRound(); }
}
const clearHole = () => saveHole(true);
async function fill(from, to) {
  if (!needTrip()) return;
  const r = await call("fill", { tripId: tripId(), round: roundNo(), from, to });
  if (r.filled !== undefined) say("Filled " + r.filled + " holes.");
  loadRound();
}
async function act(what) {
  if (!needTrip()) return;
  const r = await call(what, { tripId: tripId(), round: roundNo() });
  if (what === "attest" && r.copied !== undefined) say("Attested " + r.copied + " holes.");
  if (what === "submit") (r.done || []).forEach((d) => say(d + " submitted."));
  loadRound();
}
async function loadBets() {
  if (!needTrip()) return;
  const r = await call("bets", { tripId: tripId() });
  pools = r.pools || [];
  $("pool").innerHTML = pools.map((p, i) => "<option value='" + i + "'>" + p.title + "</option>").join("");
  showOutcomes();
  if (pools.length) say(pools.length + " bets loaded.");
}
function showOutcomes() {
  const p = pools[Number($("pool").value)];
  $("outcome").innerHTML = p ? p.outcomes.map((o, i) => "<option value='" + i + "'>" + o + " · " + Math.round(p.chances[i] * 100) + "%</option>").join("") : "";
}
async function bet() {
  const p = pools[Number($("pool").value)], o = Number($("outcome").value);
  if (!p) return say("⚠ Load the bets first.");
  const r = await call("bet", { tripId: tripId(), number: $("bettor").value, key: p.key, outcome: o, chance: p.chances[o], spend: Number($("spend").value) });
  if (r.ok) say("Bet placed: " + p.title + " · " + p.outcomes[o]);
}
async function leave() {
  if (!needTrip() || !confirm("Take every test player off this trip? Their scores on it go too.")) return;
  const r = await call("leave", { tripId: tripId() });
  say("Took off: " + ((r.done || []).join(", ") || "nobody"));
}
$("trip").value = localStorage.getItem("trip") || "";
$("trip").addEventListener("change", () => localStorage.setItem("trip", $("trip").value));
setInterval(() => { if ($("auto").checked && tripId() && !editing) loadRound(); }, 15000);
loadState();
</script></body></html>`;
