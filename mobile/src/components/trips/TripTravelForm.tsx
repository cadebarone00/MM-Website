import { AppModal as Modal } from "~/components/AppModal.tsx";
import { useState } from "react";
import DateTimePicker, { type DateTimePickerEvent } from "@react-native-community/datetimepicker";
import { Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { ScrollView } from "~/components/ScrollView.tsx";
import { SafeAreaView } from "react-native-safe-area-context";
import { ITINERARY_KIND_LABEL } from "@/lib/platform/golfTripItinerary";
import { checkLegOrder, checkTravelInput, cleanDetails, MAX_FLIGHT_LEGS, type TravelDetails, type TravelItem, type TravelKind, type TripTravel } from "@/lib/platform/tripTravel";
import { Avatar } from "~/components/Avatar.tsx";
import { SheetClose } from "~/components/SheetClose.tsx";
import { colors as defaultColors, maroonMastersColors, fonts, gutter, minTap, radius } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";

/** What a player can add themselves (dinners and tee times come from the organizer). */
export const ADDABLE: { kind: TravelKind; label: string }[] = [
  { kind: "flight", label: "Flight" }, { kind: "ride", label: "Ride or rental car" }, { kind: "lodging", label: "Lodging" }, { kind: "other", label: "Other plans" },
];

const pad = (n: number) => String(n).padStart(2, "0");
const toLocal = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
const fromLocal = (s: string) => { const [date, time] = s.split("T"); const [y, m, d] = date.split("-").map(Number); const [h, min] = (time ?? "00:00").split(":").map(Number); return new Date(y, m - 1, d, h, min); };

type Fields = { airline: string; flightNumber: string; from: string; to: string; rideType: "driving" | "rental"; place: string; seats: string; name: string; note: string; startsAt: string; endsAt: string };

/** One flight leg in the form (connecting flights: Flight 1, Flight 2, …). */
type LegFields = { airline: string; flightNumber: string; from: string; to: string; startsAt: string; endsAt: string };
const legFields = (leg?: Pick<TravelItem, "details" | "startsAt" | "endsAt">): LegFields => ({ airline: leg?.details.airline ?? "", flightNumber: leg?.details.flightNumber ?? "",
  from: leg?.details.from ?? "", to: leg?.details.to ?? "", startsAt: leg?.startsAt ?? "", endsAt: leg?.endsAt ?? "" });

/** A saved flight leg, ready for the itinerary to add / update (the itinerary gives a journey of 2+ legs its connectionId). */
export type SavedLeg = { details: TravelDetails; startsAt: string; endsAt: string | undefined };
/** Which Save was tapped: Save (just me), Save & Invite, or the organizer's Save & Assign (owner 2026-12-06). */
export type SaveShare = "none" | "invite" | "assign";

/**
 * Add / edit one of my plans in the app (website GolfTripMyTravel TravelForm, project_specs.md Golf Trips part 2f): the
 * fields change with the kind; the same checks as the website and server (`checkTravelInput`, `cleanDetails`) show under
 * each field. Save = just me; Save & Invite = save, then pick who to invite. `initial` fills a new plan (Venue → Add to
 * itinerary puts the place in). `defaultDay` starts the time on the day being looked at.
 * Flights (owner 2026-12-06, project_specs.md "Itinerary: connecting flights in one box"): Flight 1, then + Add connecting
 * flight for up to MAX_FLIGHT_LEGS legs (a new leg starts from where the last one lands, same airline); Save hands every
 * leg to `onSaveFlights`. `legs` = the journey being edited (all its legs).
 */
export function TripTravelForm({ kind, item, legs, initial, defaultDay, canAssign = false, onSave, onSaveFlights, onClose, onBack }: {
  kind: TravelKind; item?: TravelItem; legs?: TravelItem[]; initial?: TravelDetails; defaultDay?: string;
  /** The organizer: a third button, Save & Assign. */ canAssign?: boolean;
  onSave: (details: TravelDetails, startsAt: string, endsAt: string | undefined, share: SaveShare) => void;
  onSaveFlights?: (legs: SavedLeg[], share: SaveShare) => void; onClose: () => void; onBack?: () => void;
}) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const d = item?.details ?? initial ?? {};
  const [fields, setFields] = useState<Fields>({
    airline: d.airline ?? "", flightNumber: d.flightNumber ?? "", from: d.from ?? "", to: d.to ?? "", rideType: d.rideType ?? "driving",
    place: d.place ?? "", seats: d.seats !== undefined ? String(d.seats) : "", name: d.name ?? "", note: d.note ?? "",
    startsAt: item?.startsAt ?? "", endsAt: item?.endsAt ?? "",
  });
  const [problems, setProblems] = useState<ReturnType<typeof checkTravelInput>>({});
  const set = (key: keyof Fields) => (value: string) => setFields((f) => ({ ...f, [key]: value }));
  const rental = kind === "ride" && fields.rideType === "rental";
  // Flights: every leg of the journey (one for a single flight).
  const [flightLegs, setFlightLegs] = useState<LegFields[]>(() => legs?.length ? legs.map(legFields) : [legFields(item)]);
  const [legProblems, setLegProblems] = useState<ReturnType<typeof checkTravelInput>[]>([]);
  const setLeg = (index: number, key: keyof LegFields) => (value: string) => setFlightLegs((list) => list.map((leg, i) => i === index ? { ...leg, [key]: value } : leg));
  const addLeg = () => setFlightLegs((list) => { const last = list[list.length - 1]; return [...list, { ...legFields(), airline: last.airline, from: last.to }]; });
  const removeLeg = (index: number) => { setFlightLegs((list) => list.filter((_, i) => i !== index)); setLegProblems((list) => list.filter((_, i) => i !== index)); };
  const saveFlights = (invite: SaveShare) => {
    const raws = flightLegs.map((leg): TravelDetails => ({ airline: leg.airline, flightNumber: leg.flightNumber, from: leg.from, to: leg.to }));
    const order = checkLegOrder(flightLegs.map((leg) => ({ startsAt: leg.startsAt, endsAt: leg.endsAt || undefined })));
    const found = flightLegs.map((leg, i) => {
      const problems = checkTravelInput("flight", raws[i], leg.startsAt, leg.endsAt || undefined);
      return order[i] && !problems.startsAt ? { ...problems, startsAt: order[i] } : problems;
    });
    setLegProblems(found);
    if (found.some((p) => Object.keys(p).length > 0)) return;
    const saved = flightLegs.map((leg, i) => ({ details: cleanDetails("flight", raws[i]), startsAt: leg.startsAt, endsAt: leg.endsAt || undefined }));
    if (onSaveFlights) onSaveFlights(saved, invite);
    else onSave(saved[0].details, saved[0].startsAt, saved[0].endsAt, invite);
  };
  const save = (invite: SaveShare) => {
    if (kind === "flight") return saveFlights(invite);
    const raw: TravelDetails = { airline: fields.airline, flightNumber: fields.flightNumber, from: fields.from, to: fields.to, rideType: fields.rideType,
      place: fields.place, seats: fields.seats.trim() === "" ? undefined : Number(fields.seats), name: fields.name, note: fields.note, placeId: d.placeId, placeCategory: d.placeCategory };
    const endsAt = fields.endsAt || undefined;
    const found = checkTravelInput(kind, raw, fields.startsAt, endsAt);
    setProblems(found);
    if (Object.keys(found).length === 0) onSave(cleanDetails(kind, raw), fields.startsAt, endsAt, invite);
  };
  const title = `${item ? "Edit" : "Add"} ${kind === "ride" ? "ride" : ITINERARY_KIND_LABEL[kind].toLowerCase()}`;
  const when = (label: string, key: "startsAt" | "endsAt", optional = false) =>
    <WhenField label={label} value={fields[key]} optional={optional} onChange={set(key)} problem={problems[key]} defaultDay={defaultDay} />;

  return (
    <Modal visible animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={styles.page} edges={["bottom"]}>
        <View style={styles.top}>
          {onBack ? <Pressable accessibilityRole="button" accessibilityLabel="Back to add choices" onPress={onBack} style={styles.back}><Text style={styles.backText}>‹</Text></Pressable> : <View style={styles.back} />}
          <Text style={styles.title}>{title}</Text>
          <SheetClose onPress={onClose} />
        </View>
        <ScrollView contentContainerStyle={{ padding: gutter, gap: 14 }} keyboardShouldPersistTaps="handled">
          {kind === "flight" && <>
            {flightLegs.map((leg, i) => {
              const p = legProblems[i] ?? {}, previous = flightLegs[i - 1];
              const day = previous ? (previous.endsAt || previous.startsAt).slice(0, 10) || defaultDay : defaultDay;
              return <View key={i} style={[styles.leg, i > 0 && styles.legNext]} accessibilityLabel={`Flight ${i + 1}`}>
                {(flightLegs.length > 1 || onSaveFlights) && <View style={styles.legHead}>
                  <Text style={styles.legTitle}>Flight {i + 1}</Text>
                  {i > 0 && <Pressable accessibilityRole="button" accessibilityLabel={`Remove flight ${i + 1}`} onPress={() => removeLeg(i)} hitSlop={8}><Text style={styles.clear}>Remove</Text></Pressable>}
                </View>}
                <Field label="Airline" value={leg.airline} onChange={setLeg(i, "airline")} placeholder="American Airlines" />
                <Field label="Flight number" value={leg.flightNumber} onChange={setLeg(i, "flightNumber")} placeholder="AA1234" problem={p.flightNumber} upper />
                <View style={styles.pair}>
                  <Field label="From" value={leg.from} onChange={setLeg(i, "from")} placeholder="RDU" problem={p.from} upper />
                  <Field label="To" value={leg.to} onChange={setLeg(i, "to")} placeholder="PHX" problem={p.to} upper />
                </View>
                <WhenField label="Departs" value={leg.startsAt} optional={false} onChange={setLeg(i, "startsAt")} problem={p.startsAt} defaultDay={day} />
                <WhenField label="Lands (optional)" value={leg.endsAt} optional onChange={setLeg(i, "endsAt")} problem={p.endsAt} defaultDay={leg.startsAt.slice(0, 10) || day} />
              </View>;
            })}
            {onSaveFlights && flightLegs.length < MAX_FLIGHT_LEGS && <Pressable accessibilityRole="button" onPress={addLeg} style={styles.addLeg}>
              <Text style={styles.addLegText}>+ Add connecting flight</Text>
            </Pressable>}
          </>}
          {kind === "ride" && <>
            <View style={styles.choice} accessibilityRole="radiogroup" accessibilityLabel="Ride type">
              {(["driving", "rental"] as const).map((t) => <Pressable key={t} accessibilityRole="radio" accessibilityState={{ checked: fields.rideType === t }} onPress={() => set("rideType")(t)} style={[styles.choiceItem, fields.rideType === t && styles.on]}>
                <Text style={[styles.choiceText, fields.rideType === t && styles.onText]}>{t === "driving" ? "I'm driving" : "Rental car"}</Text></Pressable>)}
            </View>
            {rental ? <Field label="Pickup at" value={fields.place} onChange={set("place")} placeholder="PHX Rental Car Center" />
              : <View style={styles.pair}>
                <Field label="Driving from" value={fields.from} onChange={set("from")} placeholder="Tucson" problem={problems.from} />
                <Field label="To (optional)" value={fields.to} onChange={set("to")} placeholder="Scottsdale" />
              </View>}
            {when(rental ? "Pickup" : "Leaving", "startsAt")}{when(rental ? "Return (optional)" : "Heading back (optional)", "endsAt", true)}
            <Field label="Open seats (optional)" value={fields.seats} onChange={set("seats")} placeholder="2" problem={problems.seats} number />
          </>}
          {kind === "lodging" && <>
            <Field label="Where you're staying" value={fields.name} onChange={set("name")} placeholder="The Shorebreak Villas" problem={problems.name} />
            <Field label="Area or address (optional)" value={fields.place} onChange={set("place")} placeholder="Scottsdale" />
            {when("Check-in", "startsAt")}{when("Check-out (optional)", "endsAt", true)}
          </>}
          {kind === "other" && <>
            <Field label="What" value={fields.name} onChange={set("name")} placeholder="Spa appointment" problem={problems.name} />
            {when("When", "startsAt")}
            <Field label="Where (optional)" value={fields.place} onChange={set("place")} placeholder="Hotel spa" />
            <Field label="Note (optional)" value={fields.note} onChange={set("note")} placeholder="Booked for 2" />
          </>}
        </ScrollView>
        <View style={styles.actions}>
          <Pressable accessibilityRole="button" onPress={() => save("none")} style={styles.secondary}><Text style={styles.secondaryText}>Save</Text></Pressable>
          <Pressable accessibilityRole="button" onPress={() => save("invite")} style={canAssign ? styles.secondary : styles.primary}><Text style={canAssign ? styles.secondaryText : styles.primaryText}>Save & Invite</Text></Pressable>
        </View>
        {canAssign && <View style={[styles.actions, { paddingTop: 0 }]}>
          <Pressable accessibilityRole="button" onPress={() => save("assign")} style={styles.primary}><Text style={styles.primaryText}>Save & Assign</Text></Pressable>
        </View>}
      </SafeAreaView>
    </Modal>
  );
}

/**
 * After Save & Invite / Save & Assign: the trip's other members with a tick each (owner 2026-12-06). Each shows where they
 * are on the plan (Going / Invited / Assigned / Declined). Invite: anyone already on it is ticked and locked; a decline can
 * be invited again. Assign: only people already assigned are locked. The button is Save & Send / Save & Assign.
 */
export function InvitePeople({ travel, itemId, mode = "invite", onSend, onClose, photoOf }: { travel: TripTravel; itemId: string; mode?: "invite" | "assign"; onSend: (memberIds: string[]) => void; onClose: () => void;
  /** A trip member's profile photo by member id (owner 2026-12-02: photos, not initials). */ photoOf?: (memberId: string) => string | null | undefined }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const [picked, setPicked] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const others = travel.members.filter((m) => m.id !== travel.meId);
  const placeOf = (id: string) => travel.participants.find((p) => p.itemId === itemId && p.memberId === id);
  const label = (id: string) => { const p = placeOf(id); return !p ? "" : p.assigned ? "Assigned" : p.status === "going" ? "Going" : p.status === "invited" ? "Invited" : p.status === "declined" ? "Declined" : ""; };
  const locked = (id: string) => { const p = placeOf(id); return mode === "assign" ? !!p?.assigned : p?.status === "invited" || p?.status === "going"; };
  return (
    <Modal visible animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={styles.page} edges={["bottom"]}>
        <View style={styles.top}><View style={styles.back} /><Text style={styles.title}>{mode === "assign" ? "Assign people" : "Invite people"}</Text><SheetClose onPress={onClose} /></View>
        <ScrollView contentContainerStyle={{ padding: gutter, gap: 6 }}>
          {others.length === 0 && <Text style={styles.note}>No one else is on this trip yet.</Text>}
          {others.map((m) => {
            const already = locked(m.id), status = label(m.id), on = already || picked.includes(m.id);
            return <Pressable key={m.id} accessibilityRole="checkbox" accessibilityState={{ checked: on, disabled: already }} disabled={already}
              onPress={() => setPicked((list) => list.includes(m.id) ? list.filter((x) => x !== m.id) : [...list, m.id])} style={styles.inviteRow}>
              <Avatar name={m.name} photoUrl={photoOf?.(m.id)} size={34} />
              <Text style={styles.inviteName}>{m.name}{status ? <Text style={styles.note}>  {status}</Text> : null}</Text>
              <View style={[styles.box, on && styles.on]}>{on && <Text style={styles.onText}>✓</Text>}</View>
            </Pressable>;
          })}
        </ScrollView>
        <View style={styles.actions}>
          <Pressable accessibilityRole="button" disabled={!picked.length || busy} onPress={() => { setBusy(true); onSend(picked); }} style={[styles.primary, (!picked.length || busy) && { opacity: 0.4 }]}>
            <Text style={styles.primaryText}>{busy ? "Sending…" : mode === "assign" ? "Save & Assign" : "Save & Send"}</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    </Modal>
  );
}

/** "Flight / Ride or rental car / Lodging / Other plans" — the + Add choices. */
export function AddChoices({ onPick, onClose }: { onPick: (kind: TravelKind) => void; onClose: () => void }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.overlay} onPress={onClose}>
        <View style={styles.choices}>
          <Text style={[styles.title, { textAlign: "left" }]}>Add to my travel</Text>
          {ADDABLE.map(({ kind, label }) => <Pressable key={kind} accessibilityRole="button" onPress={() => onPick(kind)} style={styles.choiceRow}><Text style={styles.choiceRowText}>{label}</Text></Pressable>)}
          <Pressable accessibilityRole="button" onPress={onClose} style={styles.choiceRow}><Text style={[styles.choiceRowText, { color: colors.boardInk }]}>Cancel</Text></Pressable>
        </View>
      </Pressable>
    </Modal>
  );
}

export function Field({ label, value, onChange, placeholder, problem, upper = false, number = false }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string; problem?: string; upper?: boolean; number?: boolean }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  return <View style={{ flex: 1, gap: 4 }}>
    <Text style={styles.label}>{label}</Text>
    <TextInput value={value} onChangeText={onChange} placeholder={placeholder} placeholderTextColor={colors.searchFaint} accessibilityLabel={label}
      autoCapitalize={upper ? "characters" : "sentences"} keyboardType={number ? "number-pad" : "default"} style={[styles.input, !!problem && styles.inputBad]} />
    {problem && <Text style={styles.problem} accessibilityRole="alert">{problem}</Text>}
  </View>;
}

/** A local trip time "YYYY-MM-DDTHH:mm": tap to set (starts on the day being looked at), Clear for optional ones. */
export function WhenField({ label, value, onChange, problem, optional, defaultDay }: { label: string; value: string; onChange: (v: string) => void; problem?: string; optional: boolean; defaultDay?: string }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const [androidStep, setAndroidStep] = useState<"date" | "time" | null>(null);
  const start = value ? fromLocal(value) : defaultDay ? fromLocal(`${defaultDay}T12:00`) : new Date();
  const pick = (event: DateTimePickerEvent, date?: Date) => {
    if (Platform.OS !== "ios") setAndroidStep(androidStep === "date" && event.type === "set" ? "time" : null);
    if (event.type === "set" && date) onChange(toLocal(date));
  };
  return <View style={{ gap: 4 }}>
    <Text style={styles.label}>{label}</Text>
    <View style={styles.whenRow}>
      {value || Platform.OS !== "ios" ? null : <Pressable accessibilityRole="button" onPress={() => onChange(toLocal(start))} style={styles.setButton}><Text style={styles.secondaryText}>Set</Text></Pressable>}
      {Platform.OS === "ios" && value ? <DateTimePicker value={start} mode="datetime" display="compact" onChange={pick} accentColor={colors.gold} themeVariant="dark" accessibilityLabel={label} />
        : Platform.OS !== "ios" && <Pressable accessibilityRole="button" onPress={() => setAndroidStep("date")}><Text style={styles.whenText}>{value ? value.replace("T", " ") : "Set"}</Text></Pressable>}
      {optional && value ? <Pressable accessibilityRole="button" accessibilityLabel={`Clear ${label}`} onPress={() => onChange("")}><Text style={styles.clear}>Clear</Text></Pressable> : null}
    </View>
    {androidStep && <DateTimePicker value={start} mode={androidStep} onChange={pick} />}
    {problem && <Text style={styles.problem} accessibilityRole="alert">{problem}</Text>}
  </View>;
}

const createStyles = (colors: typeof defaultColors) => StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.maroon900 },
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: gutter, paddingTop: 14, minHeight: 56 },
  back: { width: minTap, height: minTap, justifyContent: "center" },
  backText: { fontFamily: fonts.regular, fontSize: 32, color: colors.cream },
  title: { flex: 1, textAlign: "center", fontFamily: fonts.bold, fontSize: 18, color: colors.cream },
  label: { fontFamily: fonts.capsSemibold, fontSize: 11, letterSpacing: 0.6, color: colors.boardGold, textTransform: "uppercase" },
  input: { minHeight: 46, paddingHorizontal: 12, borderRadius: radius.control, borderWidth: 1, borderColor: colors.boardBorderSoft, backgroundColor: colors.inputOnMaroon, color: colors.cream, fontFamily: fonts.regular, fontSize: 16 },
  inputBad: { borderColor: colors.errorOnMaroon },
  problem: { fontFamily: fonts.semibold, fontSize: 12, color: colors.errorOnMaroon },
  pair: { flexDirection: "row", gap: 10 },
  leg: { gap: 14 },
  legNext: { paddingTop: 14, borderTopWidth: 1, borderTopColor: "rgba(214,184,121,0.35)" },
  legHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  legTitle: { fontFamily: fonts.bold, fontSize: 17, color: colors.cream },
  addLeg: { minHeight: 46, borderRadius: radius.pill, borderWidth: 1.5, borderColor: colors.goldBright, alignItems: "center", justifyContent: "center" },
  addLegText: { fontFamily: fonts.bold, fontSize: 15, color: colors.goldBright },
  choice: { flexDirection: "row", borderRadius: radius.pill, borderWidth: 1, borderColor: colors.boardBorderSoft, padding: 3 },
  choiceItem: { flex: 1, minHeight: 38, alignItems: "center", justifyContent: "center", borderRadius: radius.pill },
  choiceText: { fontFamily: fonts.semibold, fontSize: 14, color: colors.boardInk },
  on: { backgroundColor: colors.goldBright, borderColor: colors.goldBright },
  onText: { color: colors.maroon900, fontFamily: fonts.bold },
  whenRow: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 44 },
  whenText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.cream },
  setButton: { minHeight: 38, paddingHorizontal: 16, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.boardBorder, justifyContent: "center" },
  clear: { fontFamily: fonts.semibold, fontSize: 14, color: colors.boardLink },
  actions: { flexDirection: "row", gap: 10, padding: gutter },
  secondary: { flex: 1, minHeight: 50, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.boardBorder, alignItems: "center", justifyContent: "center" },
  secondaryText: { fontFamily: fonts.bold, fontSize: 15, color: colors.cream },
  primary: { flex: 1, minHeight: 50, borderRadius: radius.pill, backgroundColor: colors.goldBright, alignItems: "center", justifyContent: "center" },
  primaryText: { fontFamily: fonts.bold, fontSize: 15, color: colors.maroon900 },
  note: { fontFamily: fonts.regular, fontSize: 13, color: colors.boardInk },
  inviteRow: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 54 },
  inviteName: { flex: 1, fontFamily: fonts.semibold, fontSize: 15, color: colors.cream },
  box: { width: 24, height: 24, borderRadius: 6, borderWidth: 1, borderColor: colors.boardBorder, alignItems: "center", justifyContent: "center" },
  overlay: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(0,0,0,0.5)" },
  choices: { padding: gutter, paddingBottom: 36, gap: 4, borderTopLeftRadius: radius.card, borderTopRightRadius: radius.card, backgroundColor: colors.maroon900 },
  choiceRow: { minHeight: 52, justifyContent: "center", borderTopWidth: 1, borderTopColor: "rgba(255,255,255,0.08)" },
  choiceRowText: { fontFamily: fonts.semibold, fontSize: 16, color: colors.cream },
});

const defaultStyles = createStyles(defaultColors);
const modStyles = createStyles(maroonMastersColors as unknown as typeof defaultColors);
