import type { StyleSpecification } from "maplibre-gl";

/**
 * Satellite photos for the GPS map: USGS The National Map, "USGSImageryOnly" (US government aerial photos — free, public
 * domain, US only). Owner choice 2026-11-21 (instead of Google satellite, to keep cost at $0).
 *
 * USGS's ready-made tiles stop at zoom 16 (too blurry for one hole), so each map tile is drawn on demand by the service's
 * `export` endpoint at the exact area MapLibre asks for ({bbox-epsg-3857}). The service allows browser requests (CORS *).
 * Outside the US the photos are blank; the hole shapes and yardages still work.
 */
export const USGS_IMAGERY_TILE_URL = "https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/export"
  + "?bbox={bbox-epsg-3857}&bboxSR=3857&imageSR=3857&size=512,512&format=jpg&f=image";
/**
 * Sharper photos (owner 2026-12-17): USGS "USGSNAIPPlus", the newest USDA NAIP aerial photos at about 30 cm a pixel
 * (twice as sharp as USGSImageryOnly), also free, public domain and browser-friendly (CORS *). Drawn on top of the
 * older layer as "jpgpng" so anywhere it has no photo (outside the lower 48) shows the older photo underneath.
 */
export const USGS_SHARP_TILE_URL = "https://imagery.nationalmap.gov/arcgis/rest/services/USGSNAIPPlus/ImageServer/exportImage"
  + "?bbox={bbox-epsg-3857}&bboxSR=3857&imageSR=3857&size=512,512&format=jpgpng&f=image";
/**
 * Big sharp tiles for HQ tracing (owner 2026-12-17): the NAIP Plus server takes 11-18 s per request whatever the size,
 * so HQ asks for a few 1024-pixel tiles drawn from 2048-pixel photos (full sharpness on Retina screens) instead of many
 * small ones. Zoom 17 tiles are already finer than the 30 cm photos, so zooming in past that reuses them (no new waits).
 */
export const USGS_SHARP_BIG_TILE_URL = USGS_SHARP_TILE_URL.replace("size=512,512", "size=2048,2048");
/** Credit line shown on the map. */
export const USGS_IMAGERY_ATTRIBUTION = "Imagery: USGS The National Map";

/** A MapLibre map style that is just the USGS photos over a dark background. */
export function usgsSatelliteStyle(background = "#2a0a12", opts: { bigTiles?: boolean } = {}): StyleSpecification {
  const sharp = opts.bigTiles
    ? { type: "raster" as const, tiles: [USGS_SHARP_BIG_TILE_URL], tileSize: 1024, maxzoom: 17 }
    : { type: "raster" as const, tiles: [USGS_SHARP_TILE_URL], tileSize: 512, maxzoom: 20 };
  return {
    version: 8,
    sources: {
      usgs: { type: "raster", tiles: [USGS_IMAGERY_TILE_URL], tileSize: 512, maxzoom: 19, attribution: USGS_IMAGERY_ATTRIBUTION },
      sharp,
    },
    layers: [
      { id: "background", type: "background", paint: { "background-color": background } },
      { id: "usgs", type: "raster", source: "usgs" },
      { id: "sharp", type: "raster", source: "sharp" },
    ],
  };
}
