import { createContext, useContext } from "react";
import { colors, maroonMastersColors } from "./theme.ts";
/** Scoped to a trip's rendered tree. */
export const TripModContext = createContext(false);
export const useMaroonMastersMod = () => useContext(TripModContext);
export const useTripColors = (): typeof colors => useMaroonMastersMod() ? maroonMastersColors as unknown as typeof colors : colors;
