import { Linking, Platform, TextInput, type StyleProp, type TextStyle } from "react-native";
import { Text } from "~/components/Text.tsx";
import { localNow } from "@/lib/platform/golfTripItinerary";
import { isFlightDay } from "@/lib/platform/tripTravel";

/**
 * A flight number people can tap (owner 2026-12-06, project_specs.md "Flights: tap a flight number"). iPhone: a read-only
 * text box with Apple's flight detector on, so a tap opens Apple's own live flight card (Apple's data; we fetch nothing).
 * Android has no such detector, so a tap opens a Google search for the flight (Google's flight card). Apple can't be told a
 * date (it shows today's flight with that number), so it's only tappable on the travel day (`departs` / `lands`, local
 * "YYYY-MM-DDTHH:mm"); any other day it's plain text. Used by the Flights sheet and the itinerary's flight sheet.
 * In-app flight status / alerts are V2.
 */
export function FlightNumber({ number, departs, lands, style }: { number: string; departs: string; lands?: string; style?: StyleProp<TextStyle> }) {
  const label = `Flight ${number}, tap for live flight status`;
  if (!isFlightDay(departs, lands, localNow(new Date()))) return <Text style={style}>{number}</Text>;
  if (Platform.OS === "ios") return <TextInput value={number} editable={false} multiline scrollEnabled={false} dataDetectorTypes={["flightNumber"]}
    style={[style, { padding: 0, paddingTop: 0, margin: 0, minHeight: 0, backgroundColor: "transparent" }]} accessibilityLabel={label} />;
  if (Platform.OS === "android") return <Text accessibilityRole="link" accessibilityLabel={label}
    onPress={() => void Linking.openURL(`https://www.google.com/search?q=${encodeURIComponent(number)}`)} style={[style, { textDecorationLine: "underline" }]}>{number}</Text>;
  return <Text style={style}>{number}</Text>;
}
