import { createContext, useContext } from "react";
/** True only while rendering a trip settings detail page. */
export const TripSettingsDetailContext = createContext(false);
export const useTripSettingsDetail = () => useContext(TripSettingsDetailContext);
