import type { ImageSource } from "expo-image";
import type { DestinationPage } from "@/lib/platform/destinations";

/**
 * Pretend destinations for the simulators only (spec "Destination snapshots", owner 2026-12-17). The photo is our own app
 * picture standing in for a real credited one; the lists are samples, labeled as such.
 */
export const SAMPLE_DESTINATION_PHOTO: ImageSource = require("../../assets/images/fairway-mountains.webp");

function sample(slug: string, name: string, short: string, credit: string, names: string[]): DestinationPage {
  return {
    slug, name, short, photoUrl: null, credit, sourceUrl: null, courses: names,
    list: names.map((course, i) => ({ rank: i + 1, name: course, blurb: "Sample one-liner about why it made the list.", courseRef: null })),
  };
}

export const SAMPLE_DESTINATIONS: Record<string, DestinationPage> = {
  scottsdale: sample("scottsdale", "Scottsdale, AZ", "Scottsdale", "Photo: Sample Photographer, CC BY 4.0 (sample)",
    ["We-Ko-Pa Saguaro", "TPC Scottsdale Stadium", "Troon North Monument", "We-Ko-Pa Cholla", "Troon North Pinnacle", "Grayhawk Raptor", "Talking Stick O'odham", "The Boulders South", "Papago", "Grayhawk Talon"]),
  pinehurst: sample("pinehurst", "Pinehurst, NC", "Pinehurst", "Photo: Sample Golf Club (sample)",
    ["Pinehurst No. 2", "Pine Needles", "Mid Pines", "Pinehurst No. 4", "Tobacco Road", "Southern Pines", "Pinehurst No. 10", "Pinehurst No. 8", "Talamore", "The Cradle"]),
};
