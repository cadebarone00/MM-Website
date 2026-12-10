import * as XLSX from "xlsx";
import { readScoreGrid, templateGrid, type SheetRound, type SheetScores } from "./pastTripScoreRounds.ts";
export type { SheetRound, SheetScores };

/**
 * Import a trip → Scores → the Excel version of the template (owner 2026-12-09): the same one grid as Copy template —
 * rounds side by side, each player's scores with their Putts / Fairways / Greens rows right under them. Server only.
 */


/** The template as an Excel file: the same one grid as Copy template (rounds across, players down). */
export function scoreTemplate(rounds: SheetRound[]): Uint8Array {
  const book = XLSX.utils.book_new();
  const sheet = XLSX.utils.aoa_to_sheet(templateGrid(rounds));
  sheet["!cols"] = [{ wch: 18 }];
  XLSX.utils.book_append_sheet(book, sheet, "Scores");
  return XLSX.write(book, { type: "array", bookType: "xlsx" }) as Uint8Array;
}

/** Reads a filled-in file back (its first tab, laid out like the template). */
export function readScoreSheet(bytes: Uint8Array, rounds: SheetRound[]): SheetScores {
  let book: XLSX.WorkBook;
  try { book = XLSX.read(bytes, { type: "array" }); } catch { return { players: [], sides: [], problems: ["That file couldn't be read. Use an Excel (.xlsx) or CSV file."] }; }
  return readScoreGrid(XLSX.utils.sheet_to_json<unknown[]>(book.Sheets[book.SheetNames[0]], { header: 1, blankrows: true, defval: null }), rounds);
}
