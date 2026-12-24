"""
Trip Records, worked out a second time (owner 2026-12-20: "all calculations must be verified"). Written apart from
lib/platform/tripRecords: its own reading of the raw cards, its own rules, a flat table of holes, plain counting.
Compares every record, every scope (all time and each year), value by value and holder by holder.
  npx tsx scripts/records/dump.mts && npx tsx scripts/records/build.mts && python3 scripts/records/audit.py
"""
import json, re, sys
from collections import defaultdict
from fractions import Fraction as Fr
from itertools import combinations, product

raw = json.load(open("out/records/all.json"))
app = json.load(open("out/records/app.json"))
OWN = {"Fourball", "Singles", "Stroke Play", "Counting Scores"}

# Jacques Currier's missing 2026 round 3 putts, read from the website's own file (rule: a blank in the app is filled).
site = open("lib/data/scorecards-2026.ts").read()
quez = site[site.index('player: "quez-currier"'):]
quez = quez[:quez.find('player: "', 20)] if quez.find('player: "', 20) > 0 else quez
r3 = re.search(r'course: "[^"]*Classic[^"]*".*?holes: \[(.*?)\]', quez, re.S).group(1)
QUEZ = {int(h): int(p) for h, p in re.findall(r"hole: (\d+),.*?putts: (\d+)", r3)}
assert len(QUEZ) == 18

def ckey(c): return re.sub(r"\s+", " ", re.sub(r"[^a-z0-9 ]", " ", c.lower().replace("golf club", "").replace("golf course", "").replace("country club", "cc"))).replace("the ", "").strip()

def load(entry):
    t = entry["results"]; nm = {p["id"]: p["name"] for p in t["players"]}; rd = {r["number"]: r for r in t["rounds"]}
    cards, knows_side = {}, any("left" in (s.get("fairway") or []) for s in t["scores"])
    for s in t["scores"]:
        r = rd[s["round"]]; size = r.get("holes", 18); rows = []
        for i in range(size):
            st, par = s["holes"][i], r["holePars"][i]
            pu = (s.get("putts") or [None] * 18)[i]
            if pu is None and nm[s["player"]] == "Jacques Currier" and t["startDate"][:4] == "2026" and s["round"] == 3: pu = QUEZ[i + 1]
            if pu is not None and pu > st - 1: pu = st - 1
            marked = (s.get("green") or [None] * 18)[i]
            gir = None if marked is None else (st - pu + 2 <= par if pu is not None else marked == "center")
            fw = (s.get("fairway") or [None] * 18)[i]
            rows.append(dict(n=i + 1, par=par, s=st, o=st - par, pu=pu, gir=gir, fw=None if par == 3 or fw is None else fw == "center", side=fw if knows_side else None))
        assert sum(x["s"] for x in rows) == s["total"], (t["name"], s["round"], nm[s["player"]])
        cards[(s["round"], nm[s["player"]])] = dict(y=int(t["startDate"][:4]), r=s["round"], who=nm[s["player"]], course=r["course"], k=ckey(r["course"]), size=size, h=rows, tot=s["total"], tp=s["total"] - sum(x["par"] for x in rows))
    ms = []
    for m in t["matches"]:
        a, b = [[nm[x] for x in side] for side in m["sides"]]; r = rd[m["round"]]; y = int(t["startDate"][:4])
        prog = None; A = B = None
        if m.get("result") != "Forfeit":
            if r["format"] in OWN:
                A = [min(cards[(m["round"], p)]["h"][i]["s"] for p in a) for i in range(18)]; B = [min(cards[(m["round"], p)]["h"][i]["s"] for p in b) for i in range(18)]
            elif m.get("sideHoles"): A, B = m["sideHoles"]
        up = left = None; end = None
        if A:
            prog, run = [], 0
            for i in range(18):
                run += (A[i] < B[i]) - (A[i] > B[i]); prog.append(run)
            for i in range(18):
                if abs(prog[i]) > 17 - i: up, left, end = abs(prog[i]), 17 - i, i; break
            expect = 0 if prog[-1] > 0 else 1 if prog[-1] < 0 else "halved"
            assert expect == m["winner"], (t["name"], m["round"], a, b)
        elif m["winner"] != "halved" and m.get("result") != "Forfeit":
            q = re.match(r"(\d+) & (\d+)", m["result"]); up, left = (int(q[1]), int(q[2])) if q else (int(m["result"].split()[0]), 0)
        ms.append(dict(y=y, r=m["round"], f=r["format"], a=a, b=b, win=m["winner"], ff=m.get("result") == "Forfeit", prog=prog, up=up, left=left, end=end, A=A, B=B, course=r["course"], pars=r["holePars"], m=m, nas=r.get("points") == "nassau"))
    # Team points by round, from the match parts.
    tp = defaultdict(lambda: [Fr(0), Fr(0)])
    for x in ms:
        m = x["m"]
        if x["ff"]: p = [0, 0]; p[m["winner"]] = 2 if x["nas"] else 1
        elif m.get("nassau") and x["prog"]:
            g = x["prog"]; legs = [(g[8], Fr(1, 2)), (g[17] - g[8], Fr(1, 2)), (g[17], 1)]; p = [sum(w if l > 0 else w / Fr(2) if l == 0 else 0 for l, w in legs), sum(w if l < 0 else w / Fr(2) if l == 0 else 0 for l, w in legs)]
        else: p = [Fr(1, 2)] * 2 if m["winner"] == "halved" else [1 - m["winner"], m["winner"]]
        for i in (0, 1): tp[x["r"]][i] += p[i]
    for r in t["rounds"]:
        if r["format"] == "Counting Scores":
            best = [sum(sorted(c["tot"] for (n, w), c in cards.items() if n == r["number"] and next(p["team"] for p in t["players"] if p["name"] == w) == s)[: r["count"]]) for s in (0, 1)]
            tp[r["number"]] = [Fr(int(best[0] < best[1])) if best[0] != best[1] else Fr(1, 2), Fr(int(best[1] < best[0])) if best[0] != best[1] else Fr(1, 2)]
    tots = [sum(v[i] for v in tp.values()) for i in (0, 1)]
    # Individual places: gross to par; someone missing a round goes after everyone who played them all, unless they won it by forfeit.
    names = [p["name"] for p in t["players"]]; team = {p["name"]: p["team"] for p in t["players"]}
    own_rounds = sorted({n for n, _ in cards})
    miss = {w: sum((n, w) not in cards and not any(x["ff"] and x["r"] == n and w in (x["b"] if x["win"] == 1 else x["a"]) for x in ms) for n in own_rounds) for w in names}
    total = {w: sum(c["tp"] for (n, p), c in cards.items() if p == w) for w in names}
    place = {w: 1 + sum((miss[v], total[v]) < (miss[w], total[w]) for v in names) for w in names}
    return dict(id=entry["id"], y=int(t["startDate"][:4]), names=names, team=team, tn=t["teamNames"], cards=cards, ms=ms, tp=dict(tp), tots=tots, win=0 if tots[0] > tots[1] else 1 if tots[1] > tots[0] else None, place=place, own=own_rounds, rounds=t["rounds"])

ALL = sorted([load(e) for e in raw], key=lambda t: t["y"])

SPANS = {}  # trip streaks: the hole each started and ended on
def compute(T):
    out = {}
    C = [c for t in T for _, c in sorted(t["cards"].items(), key=lambda kv: kv[0][0])]
    F = [c for c in C if c["size"] == 18]; N = [c for c in C if c["size"] == 9]
    M = [m for t in T for m in sorted(t["ms"], key=lambda m: m["r"])]
    P = list(dict.fromkeys(w for t in T for w in t["names"]))
    put = lambda i, way, rows: out.__setitem__(i, (way, rows))
    R = lambda c, v, sub=0: (v, sub, (c["who"],), c["y"], c["r"])
    grp = lambda xs, f: {k: [x for x in xs if f(x) == k] for k in dict.fromkeys(map(f, xs))}
    # Round
    put("round.low", -1, [R(c, c["tot"]) for c in F]); put("round.toPar", -1, [R(c, c["tp"]) for c in F]); put("round.high", 1, [R(c, c["tot"]) for c in F]); put("round.toParHigh", 1, [R(c, c["tp"]) for c in F])
    nine = lambda c, b: sum(h["s"] for h in c["h"] if (h["n"] > 9) == b); nineo = lambda c, b: sum(h["o"] for h in c["h"] if (h["n"] > 9) == b)
    for suffix, way in (("", -1), ("High", 1)): put("round.front" + suffix, way, [R(c, nine(c, False)) for c in F]); put("round.back" + suffix, way, [R(c, nine(c, True)) for c in F]); put("round.nineHole" + suffix, way, [R(c, c["tp"]) for c in N])
    cnt = lambda c, f: sum(1 for h in c["h"] if f(h["o"]))
    for i, way, f in [("birdies", 1, lambda o: o < 0), ("fewestBirdies", -1, lambda o: o < 0), ("pars", 1, lambda o: o == 0), ("fewestPars", -1, lambda o: o == 0), ("bogeys", 1, lambda o: o == 1), ("fewestBogeys", -1, lambda o: o > 0), ("doubles", 1, lambda o: o > 1), ("fewestDoubles", -1, lambda o: o > 1)]: put("round." + i, way, [R(c, cnt(c, f)) for c in F])
    put("round.comeback", 1, [R(c, nineo(c, False) - nineo(c, True)) for c in F if nineo(c, False) > nineo(c, True)]); put("round.collapse", 1, [R(c, nineo(c, True) - nineo(c, False)) for c in F if nineo(c, False) < nineo(c, True)])
    for suffix, way in (("", -1), ("Worst", 1)): put("round.start" + suffix, way, [R(c, sum(h["o"] for h in c["h"][:3])) for c in F]); put("round.finish" + suffix, way, [R(c, sum(h["o"] for h in c["h"][15:])) for c in F])
    for k in (3, 6): put(f"round.stretch{k}", -1, [R(c, min(sum(h["o"] for h in c["h"][i:i + k]) for i in range(19 - k))) for c in F]); put(f"round.stretch{k}Worst", 1, [R(c, max(sum(h["o"] for h in c["h"][i:i + k]) for i in range(19 - k))) for c in F])
    for i, way in (("fewestKinds", -1), ("mostKinds", 1)): put("round." + i, way, [R(c, len({h["s"] for h in c["h"]})) for c in F])
    for p in (3, 4, 5):
        for suffix, way in (("", -1), ("Worst", 1)): put(f"round.par{p}s{suffix}", way, [R(c, sum(h["o"] for h in c["h"] if h["par"] == p)) for c in F if sum(h["par"] == p for h in c["h"]) > 1])
    # Holes
    X = [(c, h) for c in C for h in c["h"]]
    for p in (3, 4, 5): put(f"hole.low{p}", -1, [R(c, h["s"]) for c, h in X if h["par"] == p]); put(f"hole.high{p}", 1, [R(c, h["s"]) for c, h in X if h["par"] == p])
    put("hole.high", 1, [R(c, h["s"]) for c, h in X]); put("hole.blowup", 1, [R(c, h["o"]) for c, h in X if h["o"] > 0]); put("hole.bestToPar", -1, [R(c, h["o"]) for c, h in X if h["o"] < 0])
    G = grp(X, lambda x: (x[0]["k"], x[1]["n"])); W = lambda v, sub=0, who=(): (v, sub, tuple(sorted(who)), None, None)
    avg = lambda l: Fr(sum(l), len(l)); big = {k: [h["o"] for _, h in l] for k, l in G.items()}
    put("hole.hardest", 1, [W(avg(l)) for l in big.values() if len(l) > 3]); put("hole.easiest", -1, [W(avg(l)) for l in big.values() if len(l) > 3])
    put("hole.mostBirdied", 1, [W(sum(o < 0 for o in l)) for l in big.values() if min(l) < 0]); put("hole.neverBirdied", 1, [W(len(l)) for l in big.values() if len(l) > 7 and min(l) >= 0])
    ho = [W(avg([h["o"] for c, h in l if c["who"] == w]), sum(c["who"] == w for c, _ in l), [w]) for l in G.values() for w in {c["who"] for c, _ in l} if sum(c["who"] == w for c, _ in l) > 1]; put("hole.owned", -1, ho); put("hole.ownedWorst", 1, ho)
    # Streaks: as strings of y / n, longest run of y
    run = lambda s: max(map(len, s.split("n")), default=0); yn = lambda v: "y" if v else "n"
    tests = dict(birdies=lambda h: yn(h["o"] < 0), pars=lambda h: yn(h["o"] < 1), bogeys=lambda h: yn(h["o"] > 0), noDouble=lambda h: yn(h["o"] < 2), no3Putt=lambda h: yn(h["pu"] is not None and h["pu"] < 3), onePutts=lambda h: yn(h["pu"] is not None and h["pu"] < 2), fairways=lambda h: "" if h["par"] == 3 else yn(h["fw"]), greens=lambda h: yn(h["gir"]),
                 doubles=lambda h: yn(h["o"] > 1), noBirdie=lambda h: yn(h["o"] >= 0), threePutts=lambda h: yn(h["pu"] is not None and h["pu"] > 2), fairwaysMissed=lambda h: "" if h["par"] == 3 else yn(h["fw"] is False), greensMissed=lambda h: yn(h["gir"] is False))
    for k, f in tests.items():
        put("streak." + k, 1, [R(c, v) for c in C for v in [run("".join(map(f, c["h"])))] if v > 1])
        put(f"streak.{k}Trip", 1, [(v, 0, (w,), y, None) for (y, w), l in grp(C, lambda c: (c["y"], c["who"])).items() for v in [run("".join(f(h) for c in l for h in c["h"]))] if v > 1])
    for u in (80, 90): put(f"streak.under{u}", 1, [W(v, 0, [w]) for w, l in grp(F, lambda c: c["who"]).items() for v in [run("".join(yn(c["tot"] < u) for c in l))] if v > 1])
    side = lambda m, w: 0 if w in m["a"] else 1 if w in m["b"] else None; res = lambda m, w: "h" if m["win"] == "halved" else "w" if m["win"] == side(m, w) else "l"
    MS = {w: [m for m in M if side(m, w) is not None] for w in P}
    for k, ok in (("won", "w"), ("unbeaten", "wh"), ("lost", "l"), ("winless", "lh")): put("streak." + k, 1, [W(v, 0, [w]) for w in P for v in [run("".join(yn(res(m, w) in ok) for m in MS[w]))] if v > 1])
    wins = lambda t, w: t["win"] is not None and t["team"].get(w) == t["win"]
    put("streak.teamYears", 1, [W(v, 0, [w]) for w in P for v in [run("".join(yn(wins(t, w)) for t in T))] if v])
    loses = lambda t, w: t["win"] is not None and w in t["team"] and t["team"][w] in (0, 1) and t["team"][w] != t["win"]
    put("streak.teamYearsLost", 1, [W(v, 0, [w]) for w in P for v in [run("".join(yn(loses(t, w)) for t in T))] if v])
    for k, f in tests.items():
        for (y, w), l in grp(C, lambda c: (c["y"], c["who"])).items():
            marks = [(f(h), c["r"], h["n"]) for c in l for h in c["h"] if f(h)]; line = "".join(m[0] for m in marks); best = run(line)
            if best > 1: a = line.index("y" * best); SPANS[(f"streak.{k}Trip", y, w)] = [{"round": m[1], "hole": m[2]} for m in (marks[a], marks[a + best - 1])]
    # Tee and greens
    D = lambda c: [h for h in c["h"] if h["par"] > 3]; hf = lambda c: sum(bool(h["fw"]) for h in D(c)); hg = lambda c: sum(bool(h["gir"]) for h in c["h"])
    FD = [c for c in F if all(h["fw"] is not None for h in D(c))]; FG = [c for c in F if all(h["gir"] is not None for h in c["h"])]
    for i, way, L, f in (("fairways", 1, FD, hf), ("fewestFairways", -1, FD, hf), ("greens", 1, FG, hg), ("fewestGreens", -1, FG, hg)): put("tee." + i, way, [R(c, f(c)) for c in L])
    tripwho = grp(F, lambda c: (c["y"], c["who"])); whos = grp(F, lambda c: c["who"])
    Dk = lambda c: [h for h in D(c) if h["fw"] is not None]; Gk = lambda c: [h for h in c["h"] if h["gir"] is not None]
    for nm_, ks, good in (("fairwayPct", Dk, lambda h: h["fw"]), ("greenPct", Gk, lambda h: h["gir"])):
        need = 40 if nm_ == "fairwayPct" else 54
        for suffix, way in (("", 1), ("Worst", -1)):
            put(f"tee.{nm_}Trip{suffix}", way, [(Fr(sum(bool(good(h)) for c in l for h in ks(c)), sum(len(ks(c)) for c in l)), 0, (w,), y, None) for (y, w), l in tripwho.items() if sum(len(ks(c)) > 0 for c in l) > 2])
            put(f"tee.{nm_}{suffix}", way, [W(Fr(sum(bool(good(h)) for c in l for h in ks(c)), sum(len(ks(c)) for c in l)), 0, [w]) for w, l in whos.items() if sum(len(ks(c)) for c in l) >= need])
    put("tee.grinder", -1, [R(c, c["tot"]) for c in FG if hg(c) < 5]); ms_ = lambda c: [h["o"] < 1 for h in c["h"] if h["gir"] is False]
    put("tee.scrambles", 1, [R(c, sum(ms_(c))) for c in FG if any(ms_(c))])
    for suffix, way in (("", 1), ("Worst", -1)): put("tee.scramblePct" + suffix, way, [W(Fr(sum(sum(ms_(c)) for c in l), sum(len(ms_(c)) for c in l)), 0, [w]) for w, l in whos.items() if sum(len(ms_(c)) for c in l) >= 20])
    # Putting
    FP = [c for c in F if all(h["pu"] is not None for h in c["h"])]; pt = lambda c: sum(h["pu"] for h in c["h"])
    put("putt.fewest", -1, [R(c, pt(c)) for c in FP]); put("putt.most", 1, [R(c, pt(c)) for c in FP]); put("putt.ones", 1, [R(c, sum(h["pu"] == 1 for h in c["h"])) for c in FP]); put("putt.threes", 1, [R(c, sum(h["pu"] > 2 for h in c["h"])) for c in FP])
    put("putt.hole", 1, [R(c, h["pu"]) for c, h in X if (h["pu"] or 0) > 2]); tot = lambda L, f: [W(v, 0, [w]) for w, l in grp(L, lambda c: c["who"]).items() for v in [sum(map(f, l))] if v]
    put("putt.zeros", 1, tot(C, lambda c: sum(h["pu"] == 0 for h in c["h"]))); put("putt.cleanRounds", 1, tot(FP, lambda c: int(max(h["pu"] for h in c["h"]) < 3)))
    for suffix, way in (("", -1), ("Worst", 1)):
        put("putt.avgTrip" + suffix, way, [(avg([pt(c) for c in l]), 0, (w,), y, None) for (y, w), l in grp(FP, lambda c: (c["y"], c["who"])).items() if len(l) > 2]); put("putt.avg" + suffix, way, [W(avg([pt(c) for c in l]), 0, [w]) for w, l in grp(FP, lambda c: c["who"]).items() if len(l) > 2])
        put("putt.onGreens" + suffix, way, [W(avg(v), 0, [w]) for w, l in whos.items() for v in [[h["pu"] for c in l for h in c["h"] if h["gir"] and h["pu"] is not None]] if len(v) > 19])
    # One trip
    fin = {t["y"]: {w: [t["cards"][(n, w)]["tp"] for n in t["own"]] for w in t["names"] if all((n, w) in t["cards"] for n in t["own"])} for t in T}
    put("trip.toPar", -1, [(sum(v), 0, (w,), y, None) for y, d in fin.items() for w, v in d.items()]); put("trip.toParHigh", 1, [(sum(v), 0, (w,), y, None) for y, d in fin.items() for w, v in d.items()])
    for i, f in (("fewestBirdies", lambda o: o < 0), ("fewestPars", lambda o: o == 0)): put("trip." + i, -1, [(sum(cnt(t["cards"][(n, w)], f) for n in t["own"]), 0, (w,), t["y"], None) for t in T for w in fin[t["y"]]])
    ch = {t["y"]: [w for w in t["names"] if t["place"][w] == 1] for t in T}
    sole = [(t, ch[t["y"]][0]) for t in T if len(ch[t["y"]]) == 1 and ch[t["y"]][0] in fin[t["y"]]]; marg = lambda t, w: sorted(sum(v) for k, v in fin[t["y"]].items() if k != w)[0] - sum(fin[t["y"]][w])
    for i, way in (("margin", 1), ("closest", -1)): put("trip." + i, way, [(marg(t, w), 0, (w,), t["y"], None) for t, w in sole])
    for i, f in (("birdies", lambda o: o < 0), ("pars", lambda o: o == 0)): put("trip." + i, 1, [(v, 0, (w,), y, None) for (y, w), l in grp(C, lambda c: (c["y"], c["who"])).items() for v in [sum(cnt(c, f) for c in l)] if v])
    rec = lambda l, w: tuple("".join(res(m, w) for m in l).count(x) for x in "wlh"); pc = lambda r: Fr(2 * r[0] + r[2], 2 * sum(r))
    TR = [(t, w, rec(l, w)) for t in T for w in t["names"] for l in [[m for m in t["ms"] if side(m, w) is not None]] if l]
    put("trip.matchPoints", 1, [(r[0] + Fr(r[2], 2), 0, (w,), t["y"], None) for t, w, r in TR]); put("trip.matchRecord", 1, [(pc(r), r[0], (w,), t["y"], None) for t, w, r in TR if sum(r) > 2])
    put("trip.fewestMatchPoints", -1, [(r[0] + Fr(r[2], 2), 0, (w,), t["y"], None) for t, w, r in TR if sum(r) > 2]); put("trip.matchRecordWorst", -1, [(pc(r), r[1], (w,), t["y"], None) for t, w, r in TR if sum(r) > 2])
    seq = [(l[i], l[i + 1]) for l in tripwho.values() for i in range(len(l) - 1)]; put("trip.improve", 1, [R(b, a["tp"] - b["tp"]) for a, b in seq if a["tp"] > b["tp"]]); put("trip.drop", 1, [R(b, b["tp"] - a["tp"]) for a, b in seq if a["tp"] < b["tp"]])
    for i, way in (("steady", -1), ("unsteady", 1)): put("trip." + i, way, [(max(v) - min(v), len(v), (w,), y, None) for (y, w), l in tripwho.items() for v in [[c["tp"] for c in l]] if len(v) > 2])
    back = {t["y"]: [sum(fin[t["y"]][w][: k + 1]) - min(sum(v[: k + 1]) for v in fin[t["y"]].values()) for k in range(len(t["own"]) - 1)] for t, w in sole}
    put("trip.comeback", 1, [(max(back[t["y"]]), 0, (w,), t["y"], None) for t, w in sole if max(back[t["y"]]) > 0]); put("trip.championWorst", 1, [R(c, c["tp"]) for t, w in sole for c in [max((t["cards"][(n, w)] for n in t["own"] if t["cards"][(n, w)]["size"] == 18), key=lambda c: c["tp"])]])
    # Career
    put("career.trips", 1, [W(sum(w in t["names"] for t in T), 0, [w]) for w in P]); put("career.rounds", 1, tot(C, lambda c: 1)); put("career.holes", 1, tot(C, lambda c: c["size"])); put("career.strokes", 1, tot(C, lambda c: c["tot"]))
    av = lambda f, need=3: [W(avg([f(c) for c in l]), 0, [w]) for w, l in whos.items() if len(l) >= need]
    put("career.birdieRate", 1, av(lambda c: cnt(c, lambda o: o < 0))); put("career.doubleRate", 1, av(lambda c: cnt(c, lambda o: o > 1)))
    for suffix, way in (("", -1), ("Worst", 1)):
        put("career.average" + suffix, way, av(lambda c: c["tot"])); put("career.toPar" + suffix, way, av(lambda c: c["tp"]))
        for p in (3, 4, 5): put(f"career.par{p}{suffix}", way, [W(avg(v), 0, [w]) for w, l in whos.items() for v in [[h["s"] for c in l for h in c["h"] if h["par"] == p]] if len(v) > 11])
    for i, f in (("eagles", lambda o: o < -1), ("birdies", lambda o: o < 0), ("pars", lambda o: o == 0), ("bogeys", lambda o: o == 1), ("doubles", lambda o: o > 1)): put("career." + i, 1, tot(C, lambda c, f=f: cnt(c, f)))
    bb = {w: [b["o"] < 0 for c in l for a, b in zip(c["h"], c["h"][1:]) if a["o"] > 0] for w, l in grp(C, lambda c: c["who"]).items()}; put("career.bounceBack", 1, [W(Fr(sum(v), len(v)), 0, [w]) for w, v in bb.items() if len(v) > 9])
    for u in (80, 90): put(f"career.under{u}", 1, tot(F, lambda c, u=u: int(c["tot"] < u)))
    for i, f in (("titles", lambda p, t: p == 1), ("seconds", lambda p, t: p == 2), ("top3", lambda p, t: p < 4), ("last", lambda p, t: p == max(t["place"].values()))): put("career." + i, 1, [W(v, 0, [w]) for w in P for v in [sum(f(t["place"][w], t) for t in T if w in t["place"])] if v])
    ta = {w: [(t["y"], avg(v)) for t in T for v in [[c["tp"] for c in F if c["y"] == t["y"] and c["who"] == w]] if len(v) > 2] for w in P}; put("career.improved", 1, [(a[1] - b[1], 0, (w,), b[0], None) for w, l in ta.items() for a, b in zip(l, l[1:]) if b[1] < a[1]]); put("career.declined", 1, [(b[1] - a[1], 0, (w,), b[0], None) for w, l in ta.items() for a, b in zip(l, l[1:]) if b[1] > a[1]])
    # Matches
    RC = {w: rec(MS[w], w) for w in P}; some = lambda f: [W(v, 0, [w]) for w in P for v in [f(RC[w])] if v]
    put("match.wins", 1, some(lambda r: r[0])); put("match.losses", 1, some(lambda r: r[1])); put("match.halves", 1, some(lambda r: r[2])); put("match.points", 1, some(lambda r: r[0] + Fr(r[2], 2))); put("match.pct", 1, [W(pc(r), r[0], [w]) for w, r in RC.items() if sum(r) > 4]); put("match.pctWorst", -1, [W(pc(r), r[1], [w]) for w, r in RC.items() if sum(r) > 4])
    for i, f in (("singles", "Singles"), ("fourball", "Fourball"), ("altShot", "Alternate Shot")):
        put("match." + i, 1, [W(pc(r), r[0], [w]) for w in P for r in [rec([m for m in MS[w] if m["f"] == f], w)] if sum(r) > 1]); put("match." + i + "Worst", -1, [W(pc(r), r[1], [w]) for w in P for r in [rec([m for m in MS[w] if m["f"] == f], w)] if sum(r) > 1])
    U = [m for m in M if m["up"]]; S = lambda m, win: m["a"] if (m["win"] == 0) == win else m["b"]; MR = lambda m, v, w: (v, 0, tuple(sorted(w)), m["y"], m["r"])
    put("match.biggestWin", 1, [MR(m, m["up"] * 100 + m["left"], S(m, True)) for m in U]); put("match.biggestLoss", 1, [MR(m, m["up"] * 100 + m["left"], S(m, False)) for m in U]); put("match.earliest", 1, [MR(m, m["left"], S(m, True)) for m in U if m["left"]])
    put("match.on18", 1, [W(v, 0, [w]) for w in P for v in [sum(w in S(m, True) for m in U if not m["left"])] if v]); dn = lambda m: max([0] + [-v if m["win"] == 0 else v for v in m["prog"]]); put("match.comeback", 1, [MR(m, dn(m), S(m, True)) for m in M if m["prog"] and m["win"] != "halved" and dn(m)])
    put("match.lostOn18", 1, [W(v, 0, [w]) for w in P for v in [sum(w in S(m, False) for m in U if not m["left"])] if v]); put("match.blownLead", 1, [MR(m, dn(m), S(m, False)) for m in M if m["prog"] and m["win"] != "halved" and dn(m)])
    # Partners and rivals
    pairs = defaultdict(list)
    for m in M:
        for s in (m["a"], m["b"]):
            if len(s) == 2: pairs[tuple(sorted(s))].append(res(m, s[0]))
    PR = {k: tuple(v.count(x) for x in "wlh") for k, v in pairs.items()}
    put("pair.best", 1, [W(pc(r), r[0], k) for k, r in PR.items() if sum(r) > 1]); put("pair.worst", -1, [W(pc(r), r[1], k) for k, r in PR.items() if sum(r) > 1]); put("pair.most", 1, [W(sum(r), 0, k) for k, r in PR.items()])
    rv = defaultdict(list)
    for m in M:
        if not m["ff"]:
            for x, z in product(m["a"], m["b"]): k = tuple(sorted((x, z))); rv[k].append(res(m, k[0]))
    RV = {k: (max(v.count("w"), v.count("l")), min(v.count("w"), v.count("l")), v.count("h")) for k, v in rv.items()}
    put("rival.most", 1, [W(sum(r), 0, k) for k, r in RV.items()]); put("rival.oneSided", 1, [W(r[0] - r[1], -r[1], k) for k, r in RV.items() if r[0] > r[1]]); put("rival.closest", -1, [W(r[0] - r[1], sum(r), k) for k, r in RV.items() if sum(r) > 2]); put("rival.neverBeaten", 1, [W(r[0], sum(r), k) for k, r in RV.items() if sum(r) > 2 and not r[1] and r[0]])
    # Teams
    tm = lambda t, s: (t["tn"][s],); TW = [t for t in T if t["win"] is not None]; put("team.titles", 1, [W(sum(t["tn"][t["win"]] == n for t in TW), 0, [n]) for n in {t["tn"][t["win"]] for t in TW}])
    put("team.points", 1, [(t["tots"][s] / sum(t["tots"]), 0, tm(t, s), t["y"], None) for t in T for s in (0, 1)]); gap = lambda t: abs(t["tots"][0] - t["tots"][1]) / sum(t["tots"]); put("team.biggest", 1, [(gap(t), 0, tm(t, t["win"]), t["y"], None) for t in TW]); put("team.closest", -1, [(gap(t), 0, tm(t, t["win"]) if t["win"] is not None else tuple(sorted(t["tn"])), t["y"], None) for t in T])
    low = {t["y"]: min(sum((t["tp"][r][t["win"]] - t["tp"][r][1 - t["win"]] for r in sorted(t["tp"])[:k]), Fr(0)) for k in range(len(t["tp"]) + 1)) for t in TW}; put("team.comeback", 1, [(-low[t["y"]] / sum(t["tots"]), 0, tm(t, t["win"]), t["y"], None) for t in TW if low[t["y"]] < 0])
    nm = lambda t, r: sum(m["r"] == r for m in t["ms"]); put("team.session", 1, [(abs(p[0] - p[1]) / Fr(p[0] + p[1]), nm(t, r), tm(t, int(p[1] > p[0])), t["y"], r) for t in T for r, p in t["tp"].items() if nm(t, r) > 1 and p[0] != p[1]])
    sh = lambda f: [MR(m, sum(v) - sum(m["pars"]), w) for m in M if m["f"] == f and m["A"] for v, w in ((m["A"], m["a"]), (m["B"], m["b"]))]; put("team.bestBall", -1, sh("Fourball")); put("team.altShot", -1, sh("Alternate Shot")); put("team.bestBallHigh", 1, sh("Fourball")); put("team.altShotHigh", 1, sh("Alternate Shot"))
    # Courses and field
    K = grp(F, lambda c: c["k"]); put("course.low", 0, [(lo, 0, tuple(sorted({c["who"] for c in l if c["tot"] == lo})), None, None) for l in K.values() for lo in [min(c["tot"] for c in l)]])
    ka = [W(avg([c["tp"] for c in l])) for l in K.values() if len(l) > 3]; put("course.hardest", 1, ka); put("course.easiest", -1, ka); rk = defaultdict(int)
    for t in T:
        for r in t["rounds"]: rk[ckey(r["course"])] += 1
    put("course.most", 1, [W(v) for v in rk.values()]); st = defaultdict(list)
    for c in C:
        for i in range(c["size"] - 2): st[(c["k"], i)].append(sum(h["o"] for h in c["h"][i:i + 3]))
    sa = [W(avg(v)) for v in st.values() if len(v) > 3]; put("course.hardStretch", 1, sa); put("course.easyStretch", -1, sa); co = [W(avg(v), len(v), [w]) for l in K.values() for w in {c["who"] for c in l} for v in [[c["tp"] for c in l if c["who"] == w]] if len(v) > 1]; put("course.owned", -1, co); put("course.ownedWorst", 1, co)
    FL = [(y, r, l) for (y, r), l in grp(F, lambda c: (c["y"], c["r"])).items() if len(l) > 3]; fr = lambda f: [(f(l), 0, (), y, r) for y, r, l in FL]; put("field.best", -1, fr(lambda l: avg([c["tp"] for c in l]))); put("field.worst", 1, fr(lambda l: avg([c["tp"] for c in l]))); put("field.birdies", 1, fr(lambda l: sum(cnt(c, lambda o: o < 0) for c in l))); put("field.doubles", 1, fr(lambda l: sum(cnt(c, lambda o: o > 1) for c in l)))
    put("field.tied", 1, [(len(w), 0, tuple(sorted(w)), y, r) for y, r, l in FL for w in [[c["who"] for c in l if c["tot"] == min(d["tot"] for d in l)]] if len(w) > 1])
    # Milestones
    ft = lambda i, rows: put("feat." + i, 0, rows); fh = lambda i, f: ft(i, [R(c, 1) for c, h in X if f(h)]); fc = lambda i, f, L=F: ft(i, [R(c, 1) for c in L if f(c)]); ov = lambda c: [h["o"] for h in c["h"]]
    fh("ace", lambda h: h["s"] == 1); fh("ace4", lambda h: h["s"] == 1 and h["par"] > 3); fh("albatross", lambda h: h["o"] < -2); fh("eagle", lambda h: h["o"] == -2); fc("eagles2", lambda c: sum(o < -1 for o in ov(c)) > 1); fc("eaglesRow", lambda c: run("".join(yn(o < -1) for o in ov(c))) > 1, C)
    for n in (3, 4, 5): fc(f"birdies{n}", lambda c, n=n: run("".join(yn(o < 0) for o in ov(c))) >= n, C)
    for p in (3, 5): fc(f"birdiePar{p}s", lambda c, p=p: len([1 for h in c["h"] if h["par"] == p]) > 1 and all(h["o"] < 0 for h in c["h"] if h["par"] == p))
    fc("firstLast", lambda c: ov(c)[0] < 0 and ov(c)[17] < 0); fc("birdieRound5", lambda c: sum(o < 0 for o in ov(c)) > 4); fc("allGreens", lambda c: hg(c) == 18, FG); fc("allFairways", lambda c: hf(c) == len(D(c)), FD); fc("putts25", lambda c: pt(c) < 25, FP)
    ft("cleanTrip", [(1, 0, (w,), t["y"], None) for t in T for w in fin[t["y"]] if len(t["own"]) > 2 and all((h["pu"] if h["pu"] is not None else 9) < 3 for n in t["own"] for h in t["cards"][(n, w)]["h"])])
    hv = [(c, ov(c)[i:i + 9]) for c in C for i in range(0, c["size"], 9)]
    for i, f in (("bogeyFreeNine", lambda v: max(v) < 1), ("allPars", lambda v: set(v) == {0}), ("underNine", lambda v: sum(v) < 0)): ft(i, [R(c, 1) for c, v in hv if f(v)])
    fc("bogeyFree", lambda c: max(ov(c)) < 1); fc("evenRound", lambda c: c["tp"] < 1); fc("underRound", lambda c: c["tp"] < 0); fc("noDoubles", lambda c: max(ov(c)) < 2); fc("sameNines", lambda c: nine(c, True) == nine(c, False) and max(ov(c)) < 1)
    for n in (80, 75, 70): fc(f"break{n}", lambda c, n=n: c["tot"] < n)
    ft("everyone90", [(1, 0, (), y, r) for y, r, l in FL if max(c["tot"] for c in l) < 90]); cd = {(t["y"],) + k: c for t in T for k, c in t["cards"].items()}
    ew = []
    for m in M:
        if m["prog"] and m["win"] != "halved" and m["f"] in OWN:
            sgn = 1 if m["win"] == 0 else -1; e = m["end"]; step = (m["prog"][e] - (m["prog"][e - 1] if e else 0)) * sgn
            if step > 0: ew += [MR(m, 1, [w]) for w in S(m, True) if cd[(m["y"], m["r"], w)]["h"][e]["o"] < -1]
    ft("eagleWin", ew); ft("win10and8", [MR(m, 1, S(m, True)) for m in U if m["up"] > 9]); ft("undefeated", [(1, 0, (w,), t["y"], None) for t, w, r in TR if sum(r) > 4 and not r[1]]); ft("perfect", [(1, 0, (w,), t["y"], None) for t, w, r in TR if sum(r) > 4 and r[0] == sum(r)])
    ft("singles", [W(1, 0, [w]) for w in P for l in [[res(m, w) for m in MS[w] if m["f"] == "Singles"]] if len(l) > 3 and "l" not in l]); ft("champion10", [(1, 0, (w,), t["y"], None) for t, w in sole if marg(t, w) > 9]); ft("wire", [(1, 0, (w,), t["y"], None) for t, w in sole if len(t["own"]) > 2 and not any(back[t["y"]])])
    ft("underTrip", [(1, 0, (w,), y, None) for y, d in fin.items() for w, v in d.items() if sum(v) < 0]); ft("backToBack", [(1, 0, (w,), b["y"], None) for a, b in zip(T, T[1:]) for w in ch[b["y"]] if w in ch[a["y"]]])
    ft("titles3", [(1, 0, (w,), [t["y"] for t in T if w in ch[t["y"]]][2], None) for w in P if sum(w in ch[t["y"]] for t in T) > 2])
    ft("tripleCrown", [(1, 0, (w,), t["y"], None) for t in T for w in ch[t["y"]] if wins(t, w) for tr in [{x: pc(r) for q, x, r in TR if q is t and sum(r) > 2}] if w in tr and tr[w] == max(tr.values())])
    ft("birdieCourse", [W(1, 0, [w]) for k, l in K.items() for w in {c["who"] for c in l} if len({h["n"] for c in l if c["who"] == w for h in c["h"] if h["o"] < 0}) == 18])
    return out

bad = checked = values = spans = 0
NAMES = app["names"]; YEARS = app["years"]
for scope, records in app["scopes"].items():
    mine = compute(ALL if scope == "all" else [t for t in ALL if t["y"] == int(scope)])
    ids = [r["id"] for r in records]
    if len(ids) != len(set(ids)): print("SAME ID TWICE", scope); bad += 1
    for missing in set(ids) ^ set(mine): print("ONLY ON ONE SIDE", scope, missing); bad += 1
    for r in records:
        if r["id"] not in mine: continue
        way, rows = mine[r["id"]]; checked += 1
        got = [(x["value"], x.get("sub", 0), tuple(sorted(w[5:] if w.startswith("team:") else NAMES[w] for w in x["who"])), YEARS[x["trip"]] if "trip" in x else None, x.get("round")) for x in r["rows"]]
        if r["id"] == "course.low": got = [g[:3] + (None, None) for g in got]
        rows = sorted(rows, key=lambda x: (-way * x[0], -x[1])) if way else rows
        near = lambda a, b: abs(float(a[0]) - float(b[0])) < 1e-9 and abs(float(a[1]) - float(b[1])) < 1e-9 and a[2:] == b[2:]
        problem = None
        for x in r["rows"]:
            if "span" in x and x["span"] != SPANS[(r["id"], YEARS[x["trip"]], NAMES[x["who"][0]])]: bad += 1; print("SPAN", r["id"], x)
        spans += sum("span" in x for x in r["rows"])
        level = sum(abs(float(x[0] - rows[0][0])) < 1e-9 and abs(float(x[1] - rows[0][1])) < 1e-9 for x in rows) if way else 0
        everyone = {w for x in rows for w in x[2]} - {w for x in got for w in x[2]}
        if r["tied"] != level: problem = f"tied {r['tied']} vs {level}"
        elif not way and everyone: problem = f"missing people {everyone}"
        elif way and any(set(x[2]) - {w for g in got for w in g[2]} for x in rows[:level]): problem = "a holder is missing"
        elif len(rows) != r["total"]: problem = f"count {r['total']} vs {len(rows)}"
        elif way and len(got) <= 24 and any(abs(float(a[0]) - float(b[0])) > 1e-9 or abs(float(a[1]) - float(b[1])) > 1e-9 for a, b in zip(got, rows)): problem = f"values {got[:3]} vs {rows[:3]}"
        else:
            left = list(rows)
            for g in got:
                hit = next((x for x in left if near(g, x)), None)
                if hit is None: problem = f"no match for {g}"; break
                left.remove(hit)
            values += len(got)
        if problem: bad += 1; print("DIFFERENT", scope, r["id"], problem)
print(f"{checked} records checked in {len(app['scopes'])} scopes, {values} rows compared, {spans} streak starts and ends, {bad} differences")
sys.exit(1 if bad else 0)
