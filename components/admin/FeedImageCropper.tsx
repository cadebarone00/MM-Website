"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Crop box for a feed post picture (website /admin → Feed posts). Click the picture in the preview, drag it to move it,
 * zoom in or out, press Use this crop. The result is a square picture (what the app's frame shows) that the admin form
 * uploads in place of the original. Zooming out past the edges leaves the same dark background the app frame has.
 */
const FRAME = 360; // on-screen square, in px
const OUTPUT = 1080; // saved picture, in px
const BACKGROUND = "#25070d"; // the app's picture frame color (Feed.tsx styles.picture)
const MIN_ZOOM = 0.3;
const MAX_ZOOM = 4;

export function FeedImageCropper({ src, onDone, onCancel }: { src: string; onDone: (file: File) => void; onCancel: () => void }) {
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 }); // picture center, from the frame center, in frame px
  const drag = useRef<{ x: number; y: number } | null>(null);
  const frame = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const img = new Image();
    if (!src.startsWith("blob:")) img.crossOrigin = "anonymous"; // so the browser lets us read the pixels back
    img.onload = () => setImage(img);
    img.onerror = () => setProblem("Couldn't open that picture for cropping. Try uploading the file again.");
    img.src = src;
  }, [src]);

  // Mouse wheel zooms (a listener of our own so the page behind doesn't scroll).
  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    const wheel = (e: WheelEvent) => { e.preventDefault(); setZoom((z) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, z * (e.deltaY < 0 ? 1.06 : 1 / 1.06)))); };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => el.removeEventListener("wheel", wheel);
  }, [image]);

  // Zoom 1 = the whole picture fits inside the frame.
  const fit = image ? Math.min(FRAME / image.naturalWidth, FRAME / image.naturalHeight) : 1;
  const width = image ? image.naturalWidth * fit * zoom : 0;
  const height = image ? image.naturalHeight * fit * zoom : 0;

  function save() {
    if (!image) return;
    const canvas = document.createElement("canvas");
    canvas.width = OUTPUT; canvas.height = OUTPUT;
    const ctx = canvas.getContext("2d");
    if (!ctx) { setProblem("Your browser can't crop pictures."); return; }
    const k = OUTPUT / FRAME;
    ctx.fillStyle = BACKGROUND; ctx.fillRect(0, 0, OUTPUT, OUTPUT);
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(image, (FRAME / 2 + offset.x - width / 2) * k, (FRAME / 2 + offset.y - height / 2) * k, width * k, height * k);
    const finish = (blob: Blob | null, type: string) => {
      if (!blob) { setProblem("Couldn't save the crop. Is the picture from another website? Upload the file instead."); return; }
      onDone(new File([blob], `feed-crop.${type === "image/png" ? "png" : "jpg"}`, { type }));
    };
    try {
      canvas.toBlob((png) => {
        if (png && png.size <= 4.5 * 1024 * 1024) finish(png, "image/png");
        else canvas.toBlob((jpg) => finish(jpg, "image/jpeg"), "image/jpeg", 0.92); // the upload limit is 5 MB
      }, "image/png");
    } catch { setProblem("Couldn't save the crop. Is the picture from another website? Upload the file instead."); }
  }

  return <div role="dialog" aria-modal="true" aria-label="Crop the picture" className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
    <div className="w-full max-w-[420px] space-y-4 rounded-lg bg-white p-4 shadow-xl">
      <p className="text-sm font-semibold">Crop the picture</p>
      <p className="text-xs text-ink-600">Drag the picture to move it. Use the slider (or your mouse wheel) to zoom in or out. The square is what the app shows.</p>
      <div ref={frame} className="relative mx-auto touch-none select-none overflow-hidden" style={{ width: FRAME, maxWidth: "100%", aspectRatio: "1", background: BACKGROUND, cursor: "grab" }}
        onPointerDown={(e) => { drag.current = { x: e.clientX, y: e.clientY }; e.currentTarget.setPointerCapture(e.pointerId); }}
        onPointerMove={(e) => { const d = drag.current; if (!d) return; drag.current = { x: e.clientX, y: e.clientY }; setOffset((o) => ({ x: o.x + e.clientX - d.x, y: o.y + e.clientY - d.y })); }}
        onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- a local crop surface, not a page image */}
        {image && <img src={src} alt="" draggable={false} className="pointer-events-none absolute max-w-none" style={{ width, height, left: FRAME / 2 + offset.x - width / 2, top: FRAME / 2 + offset.y - height / 2 }} />}
        {!image && !problem && <p className="p-4 text-sm text-white">Loading…</p>}
      </div>
      <label className="flex items-center gap-3 text-sm">Zoom
        <input type="range" className="flex-1" min={MIN_ZOOM} max={MAX_ZOOM} step={0.01} value={zoom} disabled={!image} onChange={(e) => setZoom(Number(e.target.value))} />
      </label>
      {problem && <p role="alert" className="rounded border border-amber-500 bg-amber-50 p-3 text-sm">{problem}</p>}
      <div className="flex flex-wrap gap-3">
        <button type="button" disabled={!image} className="rounded bg-maroon-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50" onClick={save}>Use this crop</button>
        <button type="button" className="rounded border px-4 py-2 text-sm font-semibold" onClick={() => { setZoom(1); setOffset({ x: 0, y: 0 }); }}>Reset</button>
        <button type="button" className="text-sm underline" onClick={onCancel}>Cancel</button>
      </div>
    </div>
  </div>;
}
