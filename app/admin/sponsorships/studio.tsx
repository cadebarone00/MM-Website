"use client";
import { useEffect, useState } from "react";
import styles from "./studio.module.css";

type Sponsor = { id: string; name: string };
type Creative = { sponsorId?: string; id: string; name: string; text: string; background: string; color: string; image: string; rotation?: "horizontal" | "clockwise" | "counterclockwise" };
type Placement = { id: string; creative: string; side: "left" | "right"; date: string; seconds: number };
const KEY = "maroon-sponsor-studio-v1";
const blank = (sponsorId: string): Creative => ({ sponsorId, id: crypto.randomUUID(), name: "New creative", text: "YOUR\nBRAND", background: "#741c32", color: "#f9eacb", image: "" });
const BALATA_BANNERS: Creative[] = [
 { id: "balata-side-left-v1", sponsorId: "balata", name: "Balata - left", text: "Balata", background: "#173e2f", color: "#ffffff", image: "", rotation: "clockwise" },
 { id: "balata-side-right-v1", sponsorId: "balata", name: "Golf - right", text: "Golf", background: "#a9d7aa", color: "#173e2f", image: "", rotation: "counterclockwise" },
];
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`; };
export function SponsorshipStudio() {
 const [sponsors, setSponsors] = useState<Sponsor[]>([{id: "balata", name: "Balata"}]), [sponsorId, setSponsorId] = useState("balata"), [libraryOpen, setLibraryOpen] = useState(false), [newSponsor, setNewSponsor] = useState("");
 const [creatives, setCreatives] = useState<Creative[]>([]), [placements, setPlacements] = useState<Placement[]>([]), [selected, setSelected] = useState(""), [date, setDate] = useState(""), [tick, setTick] = useState(0), [ready, setReady] = useState(false), [message, setMessage] = useState("");
 // Hydrate browser-only drafts after the server-rendered shell mounts.
 useEffect(() => {
  // eslint-disable-next-line react-hooks/set-state-in-effect
  const day = today(); setDate(day);
  try {
   const saved = JSON.parse(localStorage.getItem(KEY) || "null");
   if (saved && (!Array.isArray(saved.creatives) || !Array.isArray(saved.placements))) throw new Error("Invalid stored data");
   const existing: Creative[] = (saved?.creatives ?? []).map((c: Creative) => ({ ...c, sponsorId: c.sponsorId || "balata" }));
   const existingPlacements: Placement[] = saved?.placements ?? [];
   if (!saved?.balataBannersAdded) {
    for (const banner of BALATA_BANNERS) if (!existing.some(c => c.id === banner.id)) existing.push({ ...banner });
    if (!existingPlacements.some(p => p.date === day)) existingPlacements.push(
     {id: crypto.randomUUID(), creative: BALATA_BANNERS[0].id, side: "left", date: day, seconds: 6},
     {id: crypto.randomUUID(), creative: BALATA_BANNERS[1].id, side: "right", date: day, seconds: 6},
    );
   }
   setCreatives(existing); setPlacements(existingPlacements);
   setSelected(existing.find(c => c.id === BALATA_BANNERS[0].id)?.id || existing.find(c => c.sponsorId === "balata")?.id || "");
   if (Array.isArray(saved?.sponsors)) setSponsors([{id: "balata", name: "Balata"}, ...saved.sponsors.filter((s: Sponsor) => s.id !== "balata")]);
   setReady(true);
  } catch { setMessage("Could not read saved studio data. Your existing data has not been replaced."); }
 }, []);
 // Storage failures must be surfaced to the editor.
 // eslint-disable-next-line react-hooks/set-state-in-effect
 useEffect(() => { if (!ready) return; try { localStorage.setItem(KEY, JSON.stringify({creatives, placements, sponsors, balataBannersAdded: true})); setMessage(""); } catch { setMessage("Could not save in this browser. Try a smaller image or remove a creative."); } }, [creatives, placements, sponsors, ready]);
 useEffect(() => { const timer = setInterval(() => setTick(Date.now()), 250); return () => clearInterval(timer); }, []);
 const sponsor = sponsors.find(s => s.id === sponsorId) || sponsors[0];
 const libraryCreatives = creatives.filter(c => (c.sponsorId || "balata") === sponsorId);
 const creative = libraryCreatives.find(c => c.id === selected);
 const selectSponsor = (id: string) => { setSponsorId(id); setSelected(creatives.find(c => (c.sponsorId || "balata") === id)?.id || ""); setLibraryOpen(false); };
 const update = (patch: Partial<Creative>) => setCreatives(cs => cs.map(c => c.id === selected ? {...c, ...patch} : c));
 const active = (side: "left" | "right") => { const list = placements.filter(p => p.side === side && p.date === date && creatives.some(c => c.id === p.creative)); const total = list.reduce((n,p) => n + Math.max(1,p.seconds), 0); if (!total) return undefined; let position = Math.floor(tick / 1000) % total; for (const p of list) { position -= Math.max(1,p.seconds); if (position < 0) return creatives.find(c => c.id === p.creative); } };
 const add = (side: "left" | "right") => { if (creative && date) setPlacements(ps => [...ps, {id: crypto.randomUUID(), creative: selected, side, date, seconds: 6}]); };
 const editPlacement = (id: string, patch: Partial<Placement>) => setPlacements(ps => ps.map(p => p.id === id ? {...p, ...patch} : p));
 const move = (id: string, direction: number) => setPlacements(ps => { const rows = ps.filter(p => p.date === date && p.side === ps.find(x => x.id === id)?.side); const index = rows.findIndex(p => p.id === id), other = rows[index + direction]; if (!other) return ps; const a = ps.findIndex(p => p.id === id), b = ps.findIndex(p => p.id === other.id), copy = [...ps]; [copy[a], copy[b]] = [copy[b], copy[a]]; return copy; });
 const upload = (file?: File) => { if (!file) return; if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 1400000) { setMessage("Choose a PNG, JPEG or WebP image under 1.4 MB."); return; } const reader = new FileReader(); reader.onload = () => update({image: String(reader.result)}); reader.onerror = () => setMessage("Could not read the image."); reader.readAsDataURL(file); };
 const publish = async () => {
  if (placements.some(p => p.date === date && !creatives.some(c => c.id === p.creative))) { setMessage("A scheduled creative is missing. Repair the lineup before publishing."); return; }
  const side = (which: "left" | "right") => placements.filter(p => p.date === date && p.side === which).flatMap(p => { const c = creatives.find(item => item.id === p.creative); return c ? [{ text: c.text, background: c.background, color: c.color, image: c.image, rotation: c.rotation || "horizontal", seconds: p.seconds }] : []; });
  try { const response = await fetch("/api/admin/board-ads", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ day: date, lineup: { left: side("left"), right: side("right") } }) }); const result = await response.json(); setMessage(response.ok ? `Published the ${date} lineup.` : result.error || "Could not publish the lineup."); } catch { setMessage("Could not publish the lineup. Try again."); }
 };
 return <main className={styles.page}><header className={styles.header}><div><a href="/admin">Admin dashboard</a><p className={styles.eyebrow}>SPONSORSHIPS & UI</p><h1>Scoreboard studio</h1><p>Design the side panels and plan what plays on each day.</p></div><div className={styles.libraryMenu}><button type="button" aria-expanded={libraryOpen} aria-controls="sponsor-libraries" onClick={() => setLibraryOpen(open => !open)}>Sponsor libraries</button>{libraryOpen && <div id="sponsor-libraries" className={styles.libraryDropdown}><span className={styles.eyebrow}>CHOOSE A LIBRARY</span>{sponsors.map(item => <button type="button" className={styles.libraryChoice} key={item.id} onClick={() => selectSponsor(item.id)} aria-current={item.id === sponsorId ? "true" : undefined}>{item.name} Library</button>)}<form onSubmit={e => { e.preventDefault(); const name = newSponsor.trim(); if (!name) return; if (sponsors.some(item => item.name.toLowerCase() === name.toLowerCase())) { setMessage("A library with that name already exists."); return; } const item = {id: crypto.randomUUID(), name}; setSponsors(items => [...items, item]); setSponsorId(item.id); setSelected(""); setNewSponsor(""); setLibraryOpen(false); }}><label>New sponsor<input value={newSponsor} onChange={e => setNewSponsor(e.target.value)} placeholder="Sponsor name" maxLength={80} /></label><button type="submit" disabled={!newSponsor.trim()}>+ Add library</button></form></div>}</div></header>{message && <p role="alert" className={styles.alert}>{message}</p>}
 <div className={styles.grid}><section className={styles.card}><div className={styles.heading}><div><span className={styles.eyebrow}>01 / {sponsor.name.toUpperCase()} LIBRARY</span><h2>Side Leaderboard Banners</h2></div><button onClick={() => { const c = blank(sponsorId); if (sponsorId === "balata") { c.name = "Balata banner"; c.text = "BALATA"; } setCreatives(cs => [...cs,c]); setSelected(c.id); }}>+ New creative</button></div>
 <p className={styles.hint}>Category: Side Leaderboard Banners</p><label>Creative<select value={selected} onChange={e => setSelected(e.target.value)}><option value="">Select a creative</option>{libraryCreatives.map(c => <option value={c.id} key={c.id}>{c.name}</option>)}</select></label>
 {creative ? <><label>Name<input value={creative.name} onChange={e => update({name:e.target.value})} /></label><label>Panel text<textarea value={creative.text} onChange={e => update({text:e.target.value})} rows={3} /></label><label>Text direction<select value={creative.rotation || "horizontal"} onChange={e => update({rotation: e.target.value as Creative["rotation"]})}><option value="horizontal">Horizontal</option><option value="clockwise">Turn toward right</option><option value="counterclockwise">Turn toward left</option></select></label><div className={styles.colors}><label>Background<input type="color" value={creative.background} onChange={e => update({background:e.target.value})} /></label><label>Text<input type="color" value={creative.color} onChange={e => update({color:e.target.value})} /></label></div><label>Logo or image<input type="file" accept="image/*" onChange={e => upload(e.target.files?.[0])} /></label>{creative.image && <button onClick={() => update({image:""})}>Remove image</button>}<button className={styles.danger} onClick={() => { setCreatives(cs => cs.filter(c => c.id !== selected)); setPlacements(ps => ps.filter(p => p.creative !== selected)); setSelected(""); }}>Delete creative</button></> : <p>Add a banner to the {sponsor.name} library, then upload your artwork or design it here.</p>}</section>
 <section className={styles.card}><span className={styles.eyebrow}>02 / SCOREBOARD</span><h2>See it in place</h2><label>Preview day<input type="date" value={date} onChange={e => setDate(e.target.value)} /></label><div className={styles.board}><Panel creative={active("left")} /><div className={styles.middle}><div>BALATA <small>● LIVE</small></div><article><span>LEADERBOARD</span><p>1 &nbsp; Player One <b>−4</b></p><p>2 &nbsp; Player Two <b>−2</b></p><p>3 &nbsp; Player Three <b>E</b></p></article><footer>THE MAROON · LIVE ON THE COURSE</footer></div><Panel creative={active("right")} /></div><div className={styles.legs}>│　　　　　　　　　│</div><p className={styles.hint}>Panel proportions match the scoreboard’s narrow side spaces. Rotations play in list order.</p></section></div>
 <section className={styles.card}><span className={styles.eyebrow}>03 / DAILY LINEUP</span><h2>Plan the rotation</h2><p>Choose a creative above, then add it to either side for {date || "the selected day"}.</p><button disabled={!date || !ready} onClick={() => void publish()}>Publish this day to the app</button><div className={styles.lineups}>{(["left","right"] as const).map(side => <div key={side}><div className={styles.heading}><h3>{side === "left" ? "Left panel" : "Right panel"}</h3><button disabled={!creative || !date} onClick={() => add(side)}>+ Add selected</button></div>{placements.filter(p => p.side === side && p.date === date).map(p => <div className={styles.row} key={p.id}><strong>{creatives.find(c => c.id === p.creative)?.name || "Missing creative"}</strong><label>Seconds<input type="number" min="1" max="3600" value={p.seconds} onChange={e => editPlacement(p.id, {seconds: Math.max(1, Math.min(3600, Number(e.target.value) || 1))})} /></label><button aria-label="Move up" onClick={() => move(p.id,-1)}>↑</button><button aria-label="Move down" onClick={() => move(p.id,1)}>↓</button><button aria-label="Remove placement" onClick={() => setPlacements(ps => ps.filter(x => x.id !== p.id))}>×</button></div>)}{!placements.some(p => p.side === side && p.date === date) && <p className={styles.hint}>Nothing scheduled.</p>}</div>)}</div></section></main>;
}
function Panel({creative}: {creative?: Creative}) { return <div className={styles.panel} style={{background:creative?.background || "#111413", color:creative?.color}}>{creative?.image && <img src={creative.image} alt="" />}<span className={creative?.rotation === "clockwise" ? styles.clockwise : creative?.rotation === "counterclockwise" ? styles.counterclockwise : undefined}>{creative?.text}</span></div>; }
