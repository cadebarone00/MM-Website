import { AppModal as Modal } from "~/components/AppModal.tsx";
import { GRABBER_SPACE } from "~/components/SheetGrabber.tsx";
import { useEffect, useMemo, useState } from "react";
import { Alert, Linking, Pressable, RefreshControl, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { ScrollView } from "~/components/ScrollView.tsx";
import { SafeAreaView } from "react-native-safe-area-context";
import * as SecureStore from "expo-secure-store";
import { SymbolView, type SFSymbol } from "expo-symbols";
import { LiftedBox } from "~/components/LiftedBox.tsx";
import { itineraryByDay, itineraryCategory, itineraryIcon, itineraryLongDate, itineraryTime, itineraryWeekday, localNow, withGolfRounds, type ItineraryIcon, type ItineraryItem } from "@/lib/platform/golfTripItinerary";
import { connectionLegs, itineraryFor, layoverLabel, type TravelItem, type TravelKind } from "@/lib/platform/tripTravel";
import type { PlanChange, useTripPlans } from "~/lib/useTripPlans.ts";
import { useTripScroll } from "~/lib/tripScroll.ts";
import { colors as defaultColors, maroonMastersColors, fonts, gutter, minTap, radius, withAlpha } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";
import { AddChoices, InvitePeople, TripTravelForm, type SavedLeg, type SaveShare } from "./TripTravelForm.tsx";
import { FlightNumber } from "./FlightNumber.tsx";
import { picturesBuilt, placeCardReady, showApplePlaceCard, useApplePicture, type PictureKind } from "~/lib/applePlaceCard.ts";
import { apiRaw } from "~/lib/api.ts";
import type { Place } from "@/lib/platform/venuePlaces";
import { ReviewsSheet } from "./TripVenue.tsx";
import { RateOnePlace } from "./TripExtras.tsx";
import { PretendNewEvent, PretendPlaceCard, usePretendApple } from "~/components/PretendApple.tsx";
import type { CalendarEvent } from "~/lib/tripCalendar.ts";
import { addToCalendar, calendarBuilt, useTripTimeZone } from "~/lib/addToCalendar.ts";
import { calendarEventFor } from "~/lib/tripCalendar.ts";
import { GoldBox } from "./GoldBox.tsx";
import { HoldMenu, type HoldAction } from "~/components/HoldMenu.tsx";
import { showToast } from "~/components/Toast.tsx";

type Plans = ReturnType<typeof useTripPlans>;
type Rsvp = "in" | "out";
const RSVP_KEY = "golfTripRoundRsvp";
/**
 * The icon left of each box's time (owner 2026-12-06), all icons the app already uses: the tab bar's airplane, Trip Home's
 * car / bed / activity star, Venue's category icons. Golf rounds use the golfer symbol (figure.golf), like the app header.
 */
const BOX_ICONS: Record<Exclude<ItineraryIcon, "golf">, SFSymbol> = {
  flight: "airplane", car: "car", lodging: "bed.double", dining: "fork.knife", food: "fork.knife", bars: "mug", golfPlace: "flag", coffee: "cup.and.saucer", todo: "ticket", other: "star",
};
const BOX_ICON_SIZE = 16;
function BoxIcon({ icon, color }: { icon: ItineraryIcon; color: string }) {
  return icon === "golf" ? <SymbolView name="figure.golf" size={BOX_ICON_SIZE + 2} tintColor={color} accessible={false} />
    : <SymbolView name={BOX_ICONS[icon]} size={BOX_ICON_SIZE} tintColor={color} accessible={false} />;
}
const newId = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
/** Play / Sit out per round, on this phone only (the website keeps it on the device too until it's saved with the trip). */
const readRsvps = (trip: string): Record<string, Rsvp> => { try { return (JSON.parse(SecureStore.getItem(RSVP_KEY) ?? "{}") as Record<string, Record<string, Rsvp>>)[trip] ?? {}; } catch { return {}; } };
const writeRsvp = (trip: string, round: number, choice: Rsvp) => {
  try { const all = JSON.parse(SecureStore.getItem(RSVP_KEY) ?? "{}") as Record<string, Record<string, Rsvp>>; SecureStore.setItem(RSVP_KEY, JSON.stringify({ ...all, [trip]: { ...all[trip], [round]: choice } })); } catch { /* kept for this visit */ }
};

/**
 * The trip's Itinerary tab in the app (website ItineraryList, project_specs.md Golf Trips part 2f): one day at a time
 * (< weekday / date >, opens on today), that day's plans in time order grouped by type. Golf rounds: Play / Sit out until
 * the tee time; invites: Accept / Decline; tap a plan for its sheet (Open in Maps, Edit / Delete my own); + Add a flight,
 * ride, lodging or other plan. Saved through useTripPlans (my plans on my account).
 */
export function TripItinerary({ tripId, destination = "", plans, rounds, tripDays, activeRound, refreshing, onRefresh, photoOf }: {
  tripId: string; /** The trip destination (helps Apple find plan places). */ destination?: string; plans: Plans; rounds: { number: number; date: string; course: string }[]; tripDays: string[]; activeRound?: number; refreshing: boolean; onRefresh: () => void;
  /** A trip member's profile photo by member id (for Invite people). */ photoOf?: (memberId: string) => string | null | undefined;
}) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const zone = useTripTimeZone(tripId);
  const { travel, change, status } = plans;
  const tripScroll = useTripScroll(); // tucks the trip header away while scrolling down
  const items = useMemo(() => withGolfRounds(itineraryFor(travel), rounds), [travel, rounds]);
  const days = itineraryByDay(items, tripDays);
  const [now] = useState(() => localNow(new Date()));
  const [picked, setPicked] = useState<number | null>(null);
  const [rsvps, setRsvps] = useState(() => readRsvps(tripId));
  const [open, setOpen] = useState<ItineraryItem | null>(null);
  const [choosing, setChoosing] = useState(false);
  /** `legs`: editing a flight = every leg of its journey (connecting flights, owner 2026-12-06). */
  const [form, setForm] = useState<{ kind: TravelKind; item?: TravelItem; legs?: TravelItem[] } | null>(null);
  /** The people picker after Save & Invite / Save & Assign: which plan (any of its items) and which way. */
  const [inviting, setInviting] = useState<{ itemId: string; mode: "invite" | "assign" } | null>(null);
  const openPicker = (itemId: string, share: SaveShare) => { if (share !== "none") setInviting({ itemId, mode: share }); };
  const today = days.findIndex(({ day }) => day === now.slice(0, 10));
  const index = days.length ? Math.min(days.length - 1, picked ?? Math.max(0, today)) : 0;
  const day = days[index];
  const mine = (id: string) => travel.items.find((i) => i.id === id.split(":")[0] && i.source === "mine" && i.createdBy === travel.meId);
  const goingWith = (id: string) => travel.participants.filter((p) => p.itemId === id.split(":")[0] && p.status === "going").map((p) => travel.members.find((m) => m.id === p.memberId)?.name ?? "").filter(Boolean);
  const setRsvp = (round: number, choice: Rsvp) => { writeRsvp(tripId, round, choice); setRsvps((r) => ({ ...r, [round]: choice })); };
  const itemOf = (id: string) => travel.items.find((i) => i.id === id.split(":")[0]);
  /** Every leg of a flight's journey (just the item for anything else). */
  const legsOf = (item: TravelItem) => connectionLegs(travel, item);
  /** Press-and-hold menu for a plan you added: Edit, Remove (asks first). Others' plans and rounds get none. */
  const holdActions = (row: ItineraryItem): HoldAction[] => {
    const own = mine(row.id);
    if (!own) return [];
    const legs = own.kind === "flight" ? legsOf(own) : undefined;
    return [
      { label: "Edit plan", icon: "pencil", onPress: () => setForm({ kind: own.kind, item: own, legs }) },
      { label: "Remove", icon: "trash", destructive: true, onPress: () => Alert.alert("Remove this plan?", undefined,
        [{ text: "Keep plan", style: "cancel" }, { text: "Remove", style: "destructive", onPress: () => plans.deletePlan(own.id) }]) },
    ];
  };
  /**
   * Save a flight journey in one save: legs already saved are updated in order, new legs added, dropped legs removed. 2+ legs
   * share a connectionId (kept when editing); one leg has none. A leg added while editing is shared with the same people
   * as the journey's first leg.
   */
  const saveFlights = (saved: SavedLeg[], share: SaveShare) => {
    const old = form?.legs ?? (form?.item ? [form.item] : []);
    const connectionId = saved.length > 1 ? old.find((l) => l.details.connectionId)?.details.connectionId ?? newId("cx") : undefined;
    // Already shared: one edit of the shared plan (everyone's copy; everyone on it is told).
    const planId = old[0]?.sharedPlanId;
    if (planId) {
      const items = saved.map(({ details: d, startsAt, endsAt }, i) => ({ id: old[i]?.id ?? newId("tr"), kind: "flight" as const, details: connectionId ? { ...d, connectionId } : d, startsAt, endsAt, joinPolicy: old[i]?.joinPolicy ?? "invite" as const }));
      setForm(null);
      void plans.editShared(planId, items).then((ok) => { if (ok) openPicker(items[0].id, share); });
      return;
    }
    const sharedWith = old[0] ? travel.participants.filter((p) => p.itemId === old[0].id && p.memberId !== travel.meId && (p.status === "invited" || p.status === "going")).map((p) => p.memberId) : [];
    const changes: PlanChange[] = [], ids: string[] = [];
    saved.forEach(({ details: d, startsAt, endsAt }, i) => {
      const details = connectionId ? { ...d, connectionId } : d;
      const existing = old[i];
      if (existing) { changes.push({ type: "update", id: existing.id, changes: { details, startsAt, endsAt, joinPolicy: existing.joinPolicy } }); ids.push(existing.id); return; }
      const id = newId("tr");
      changes.push({ type: "add", item: { id, kind: "flight", details, startsAt, endsAt, joinPolicy: "none" } }); ids.push(id);
      if (sharedWith.length) changes.push({ type: "invite", id, memberIds: sharedWith });
    });
    for (const leg of old.slice(saved.length)) changes.push({ type: "remove", id: leg.id });
    change(changes.length === 1 ? changes[0] : { type: "batch", changes });
    setForm(null);
    openPicker(ids[0], share);
  };

  return (
    <ScrollView onScroll={tripScroll} scrollEventThrottle={16} contentContainerStyle={{ paddingBottom: 48 }} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.goldBright} />}>
      {day ? <View style={styles.dayHead} accessibilityLabel={`${itineraryWeekday(day.day)}, ${itineraryLongDate(day.day)}`}>
        <Pressable accessibilityRole="button" accessibilityLabel="Previous day" disabled={index === 0} onPress={() => setPicked(index - 1)} style={styles.step}><SymbolView name="chevron.left" size={20} weight="semibold" tintColor={colors.cream} style={index === 0 ? styles.hidden : undefined} /></Pressable>
        <View style={{ alignItems: "center" }}><Text style={styles.weekday}>{itineraryWeekday(day.day)}</Text><Text style={styles.date}>{itineraryLongDate(day.day)}</Text></View>
        <Pressable accessibilityRole="button" accessibilityLabel="Next day" disabled={index >= days.length - 1} onPress={() => setPicked(index + 1)} style={styles.step}><SymbolView name="chevron.right" size={20} weight="semibold" tintColor={colors.cream} style={index >= days.length - 1 ? styles.hidden : undefined} /></Pressable>
      </View> : <GoldBox style={styles.card}><Text style={styles.cardTitle}>Itinerary</Text><Text style={styles.muted}>Nothing on the itinerary yet</Text></GoldBox>}

      {day?.items.map((item, i) => {
        const round = item.round, invite = item.invite;
        const isLive = round !== undefined && round === activeRound;
        const choice: Rsvp | undefined = round !== undefined ? rsvps[round] ?? "in" : invite ? (invite.status === "going" ? "in" : invite.status === "declined" ? "out" : undefined) : undefined;
        const locked = round !== undefined && now >= (item.timeTbd ? `${item.startsAt.slice(0, 10)}T23:59` : item.startsAt.slice(0, 16));
        const showType = i === 0 || itineraryCategory(day.items[i - 1]) !== itineraryCategory(item);
        return <View key={item.id} style={styles.entry}>
          {showType && <Text style={styles.type}>{itineraryCategory(item)}</Text>}
          {/* No-outline lifted box, like the Golf tab's match boxes. */}
          {/* Press and hold your own plan: Apple's menu (native iOS step 2). */}
          <HoldMenu actions={holdActions(item)}>
          <Pressable accessibilityRole="button" accessibilityLabel={`${itineraryCategory(item)}: ${item.title}, ${item.timeTbd ? "tee time TBD" : itineraryTime(item.startsAt)}`}
            onPress={() => setOpen(item)} style={({ pressed }) => pressed && { opacity: 0.9 }}>
            <LiftedBox outline="none" contentStyle={styles.box}>
            <View style={[styles.boxTop, choice !== "out" && styles.boxTopLine]}>
              <View style={styles.boxWhen}>
                <View style={styles.boxIcon}><BoxIcon icon={itineraryIcon(item)} color={colors.avatarGold} /></View>
                <Text style={styles.boxTime}>{item.timeTbd ? "Tee time TBD" : itineraryTime(item.startsAt)}</Text>
              </View>
              {round !== undefined && <View style={styles.rsvp} accessibilityLabel={`Round ${round}: play or sit out`}>
                <Pressable accessibilityRole="button" accessibilityState={{ selected: choice === "out", disabled: locked }} disabled={locked}
                  onPress={() => { if (choice !== "out") Alert.alert(`Sit out Round ${round}?`, "You'll be taken out of any individual competition for this round. You can change your mind until the tee time.", [
                    { text: "Cancel", style: "cancel" }, { text: "Sit out", style: "destructive", onPress: () => setRsvp(round, "out") }]); }}
                  style={[styles.rsvpButton, styles.sit, choice === "out" && styles.sitOn, locked && styles.dim]}><Text style={[styles.rsvpText, styles.sitText, choice === "out" && styles.rsvpTextOn]}>Sit out</Text></Pressable>
                <Pressable accessibilityRole="button" accessibilityState={{ selected: choice === "in", disabled: locked }} disabled={locked} onPress={() => setRsvp(round, "in")}
                  style={[styles.rsvpButton, styles.play, choice === "in" && styles.playOn, locked && styles.dim]}><Text style={[styles.rsvpText, styles.playText, choice === "in" && styles.rsvpTextOn]}>Play</Text></Pressable>
              </View>}
              {/* Assigned by the organizer: locked on (no Accept / Decline). */}
              {invite && !invite.assigned && <View style={styles.rsvp} accessibilityLabel={`Invite from ${invite.from || "a trip member"}: accept or decline`}>
                <Pressable accessibilityRole="button" accessibilityState={{ selected: choice === "out" }}
                  onPress={() => { if (choice !== "out") Alert.alert("Decline this invite?", "You can still accept it later.", [{ text: "Cancel", style: "cancel" }, { text: "Decline", style: "destructive", onPress: () => plans.respond(invite.itemId, "decline") }]); }}
                  style={[styles.rsvpButton, styles.sit, choice === "out" && styles.sitOn]}><Text style={[styles.rsvpText, styles.sitText, choice === "out" && styles.rsvpTextOn]}>Decline</Text></Pressable>
                <Pressable accessibilityRole="button" accessibilityState={{ selected: choice === "in" }} onPress={() => plans.respond(invite.itemId, "accept")}
                  style={[styles.rsvpButton, styles.play, choice === "in" && styles.playOn]}><Text style={[styles.rsvpText, styles.playText, choice === "in" && styles.rsvpTextOn]}>Accept</Text></Pressable>
              </View>}
            </View>
            {choice !== "out" && <>
              <Text style={styles.boxTitle}>{item.title}</Text>
              {item.detail && <Text style={styles.boxDetail}>{item.detail}</Text>}
              {invite && <Text style={styles.muted}>{invite.assigned ? "Assigned by" : "Invited by"} {invite.from || "a trip member"}</Text>}
            </>}
            {choice === "in" && <Text style={[styles.tag, isLive && styles.live]}>{isLive ? "Live" : invite ? "Going" : "Playing"}</Text>}
            </LiftedBox>
          </Pressable>
          </HoldMenu>
        </View>;
      })}

      {/* Full-width Add button under the day's plans (16px from each side). */}
      {status && <Text style={[styles.muted, styles.status, status.failed && styles.bad]} accessibilityLiveRegion="polite">{status.text}</Text>}
      <Pressable accessibilityRole="button" accessibilityLabel="Add a plan" onPress={() => setChoosing(true)} style={({ pressed }) => [styles.add, pressed && { opacity: 0.8 }]}>
        <SymbolView name="plus" size={15} weight="semibold" tintColor={colors.avatarGold} /><Text style={styles.addText}>Add</Text>
      </Pressable>

      {open && <PlanSheet tripId={tripId} destination={destination} item={open} zone={zone} going={goingWith(open.id)} own={mine(open.id)} onClose={() => setOpen(null)}
        legs={itemOf(open.id)?.kind === "flight" ? legsOf(itemOf(open.id)!) : undefined}
        onEdit={(item) => { setOpen(null); setForm({ kind: item.kind, item, legs: item.kind === "flight" ? legsOf(item) : undefined }); }}
        onDelete={(id) => { setOpen(null); plans.deletePlan(id); }} />}
      {choosing && <AddChoices onClose={() => setChoosing(false)} onPick={(kind) => { setChoosing(false); setForm({ kind }); }} />}
      {form && <TripTravelForm kind={form.kind} item={form.item} legs={form.legs} defaultDay={day?.day} canAssign={plans.isOrganizer} onClose={() => setForm(null)} onSaveFlights={saveFlights}
        onBack={form.item ? undefined : () => { setForm(null); setChoosing(true); }}
        onSave={(details, startsAt, endsAt, share) => {
          const id = form.item?.id ?? newId("tr");
          setForm(null);
          // A shared plan: one edit for everyone (they're told what changed).
          if (form.item?.sharedPlanId) {
            const edited = { id, kind: form.item.kind, details, startsAt, endsAt, joinPolicy: form.item.joinPolicy };
            void plans.editShared(form.item.sharedPlanId, [edited]).then((ok) => { if (ok) openPicker(id, share); });
            return;
          }
          if (form.item) change({ type: "update", id, changes: { details, startsAt, endsAt, joinPolicy: form.item.joinPolicy } });
          else change({ type: "add", item: { id, kind: form.kind, details, startsAt, endsAt, joinPolicy: "none" } });
          openPicker(id, share);
        }} />}
      {/* Save & Send / Save & Assign: the plan (every leg of a connecting flight) becomes shared; they're notified. */}
      {inviting && <InvitePeople photoOf={photoOf} travel={travel} itemId={inviting.itemId} mode={inviting.mode} onClose={() => setInviting(null)}
        onSend={(memberIds) => { void plans.sharePlan(inviting.itemId, memberIds, inviting.mode).then(() => setInviting(null)); }} />}
    </ScrollView>
  );
}

/**
 * Tap a plan (spec "Itinerary plan page with a picture", Phase A): the top 35% is a free Apple picture of the place (Look
 * Around street view; satellite for tee times; a designed backup when there's none), a cream card with the key facts sits
 * over the picture's bottom edge, and the actions are a list under it: Balata Rating, Leave a Balata review, Apple Maps
 * info / Open in Maps, Add to Calendar, Edit plan, Remove from itinerary.
 */
function PlanSheet({ tripId, destination, item, zone, going, own, legs, onClose, onEdit, onDelete }: { tripId: string; /** The trip's destination, to help Apple find the place. */ destination: string;
  item: ItineraryItem; /** The trip's time zone (for Add to Calendar). */ zone: string | null; going: string[]; own: TravelItem | undefined;
  /** A flight: every leg of its journey (each with its tappable flight number, owner 2026-12-06). */ legs?: TravelItem[];
  onClose: () => void; onEdit: (item: TravelItem) => void; onDelete: (id: string) => void }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const { height } = useWindowDimensions();
  const category = itineraryCategory(item);
  const name = own?.details.name ?? item.title;
  const query = encodeURIComponent([name, own?.details.place].filter(Boolean).join(", "));
  // Trip simulator "Pretend Apple pieces": drawn copies on builds without the real add-ons (a real one always wins).
  const pretend = usePretendApple();
  const fakeCalendar = pretend && !calendarBuilt;
  const fakePlace = pretend && !placeCardReady;
  const [fakeEvent, setFakeEvent] = useState<CalendarEvent | null>(null);
  const [fakeCard, setFakeCard] = useState(false);
  const calendarEvent = () => calendarEventFor({ ...item, endsAt: legs?.length ? legs[legs.length - 1].endsAt ?? item.endsAt : item.endsAt },
    zone, { place: own?.details.place ?? null });

  // The picture: tee times from above, everything else from the street; flights and rides get the designed one.
  const kind: PictureKind = item.kind === "teeTime" || item.round != null ? "satellite" : "street";
  const findable = item.kind !== "flight" && item.kind !== "ride";
  const pictureQuery = findable ? [name, own?.details.place || destination].filter(Boolean).join(", ") : null;
  const apple = useApplePicture(pictureQuery, kind);
  const pretendPicture = pretend && !picturesBuilt && findable;
  const pictureHeight = Math.round(height * 0.85 * 0.35);

  // Balata Rating / review: plans added from Venue carry the place (our places table).
  const placeId = own?.details.placeId ?? null;
  const [place, setPlace] = useState<Place | null>(null);
  const [reviews, setReviews] = useState(false);
  const [rating, setRating] = useState(false);
  useEffect(() => {
    if (!placeId) return;
    let live = true;
    void apiRaw<{ places?: Place[] }>(`/api/golf-trips/${encodeURIComponent(tripId)}/places`).then((r) => {
      if (live && r.status === 200) setPlace((r.body?.places ?? []).find((p) => p.id === placeId) ?? null);
    });
    return () => { live = false; };
  }, [tripId, placeId]);
  const stars = place && (place.ratingCount ?? 0) > 0 && Number.isFinite(place.ratingAverage) ? Math.round(Math.max(0, Math.min(5, place.ratingAverage! / 2)) * 10) / 10 : null;
  const visitedOn = item.startsAt.slice(0, 10);
  const canRate = visitedOn <= localNow(new Date()).slice(0, 10);

  const openMaps = () => void Linking.openURL(`https://maps.apple.com/?q=${query}`);
  const appleInfo = (placeCardReady || fakePlace) && findable;
  const when = `${itineraryWeekday(item.startsAt)}, ${itineraryLongDate(item.startsAt)} · ${item.timeTbd ? "Tee time TBD" : itineraryTime(item.startsAt)}${item.endsAt && !legs?.length ? ` – ${itineraryTime(item.endsAt)}` : ""}`;

  return (
    <Modal visible animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={styles.page} edges={["bottom"]}>
        <ScrollView contentContainerStyle={{ paddingBottom: gutter }}>
          <View style={[styles.picture, { height: pictureHeight }]}>
            {apple ? <Image source={{ uri: apple.uri }} style={StyleSheet.absoluteFill} contentFit="cover" transition={250} accessibilityLabel={`Picture of ${name}`} />
              : pretendPicture ? <Image source={kind === "satellite" ? TEE_PICTURE : STREET_PICTURE} style={StyleSheet.absoluteFill} contentFit="cover" />
              : <LinearGradient colors={[colors.maroon700, colors.maroon900]} style={[StyleSheet.absoluteFill, styles.pictureBlank]}>
                {apple === undefined ? null : <SymbolView name={PLAN_ICONS[item.kind] ?? "mappin.and.ellipse"} size={54} tintColor={colors.avatarGold} />}
              </LinearGradient>}
            <LinearGradient pointerEvents="none" colors={["rgba(0,0,0,0.25)", "rgba(0,0,0,0)", "rgba(0,0,0,0)", "rgba(0,0,0,0.35)"]} locations={[0, 0.25, 0.6, 1]} style={StyleSheet.absoluteFill} />
            {apple ? <Text style={styles.credit}>{apple.credit}</Text> : pretendPicture ? <Text style={[styles.credit, styles.pretend]}>PRETEND picture</Text> : null}
          </View>

          <View style={styles.factCard}>
            <Text style={styles.factKicker}>{category}{item.detail && !legs?.length ? ` · ${item.detail}` : ""}</Text>
            <Text style={styles.factTitle}>{item.title}</Text>
            <Fact icon="calendar" text={when} />
            {own?.details.place ? <Fact icon="mappin.and.ellipse" text={own.details.place} /> : null}
            {legs?.length ? legs.map((leg, i) => <View key={leg.id} style={styles.leg}>
              {i > 0 && layoverLabel(legs[i - 1], leg) ? <Text style={styles.factMuted}>{layoverLabel(legs[i - 1], leg)}</Text> : null}
              <View style={styles.legName}>
                {leg.details.flightNumber ? <FlightNumber number={leg.details.flightNumber} departs={leg.startsAt} lands={leg.endsAt} style={styles.factText} /> : null}
                {leg.details.airline ? <Text style={styles.factText}>{leg.details.flightNumber ? " · " : ""}{leg.details.airline}</Text> : null}
              </View>
              <Text style={styles.factText}>{[leg.details.from, leg.details.to].filter(Boolean).join(" → ")}</Text>
              <Text style={styles.factMuted}>{`Departs ${itineraryTime(leg.startsAt)}${leg.endsAt ? ` · Lands ${itineraryTime(leg.endsAt)}` : ""}`}</Text>
            </View>) : null}
            <Fact icon="person.2" text={going.length ? going.join(", ") : "Just you"} />
          </View>

          <View style={styles.actions}>
            {placeId ? <Action icon="star" label="Balata Rating" detail={stars === null ? "Not rated yet" : `★ ${stars.toFixed(1)} · ${place?.ratingCount ?? 0}`} onPress={() => setReviews(true)} disabled={!place} /> : null}
            {placeId ? <Action icon="square.and.pencil" label="Leave a Balata review" detail={canRate ? undefined : "After your visit"} onPress={() => setRating(true)} disabled={!canRate} /> : null}
            {findable ? appleInfo
              ? <Action icon="info.circle" label="Apple Maps info" onPress={() => fakePlace ? setFakeCard(true) : void showApplePlaceCard(decodeURIComponent(query)).then((r) => {
                if (r === "notFound") Alert.alert("Not in Apple Maps", "Apple Maps doesn't know this spot. Opening Maps instead.", [{ text: "OK", onPress: openMaps }]);
                else if (r !== "shown") openMaps();
              })} />
              : <Action icon="map" label="Open in Maps" onPress={openMaps} /> : null}
            {/* Apple's own "New Event" screen, filled in (spec "Golf Trip Home, Apple look", Phase 3). A flight covers every leg. */}
            {calendarBuilt || fakeCalendar ? <Action icon="calendar.badge.plus" label="Add to Calendar"
              onPress={() => fakeCalendar ? setFakeEvent(calendarEvent()) : void addToCalendar(calendarEvent()).then((r) => { if (r === "unavailable") showToast("Couldn't open Calendar. Try again in a moment."); })} /> : null}
            {own ? <Action icon="pencil" label="Edit plan" onPress={() => onEdit(own)} /> : null}
            {own ? <Action icon="trash" label="Remove from itinerary" danger last onPress={() => Alert.alert("Remove this plan?", legs && legs.length > 1 ? `All ${legs.length} flights come off your itinerary.` : "It comes off your itinerary.", [{ text: "Keep plan", style: "cancel" }, { text: "Remove", style: "destructive", onPress: () => onDelete(own.id) }])} /> : null}
          </View>
        </ScrollView>
        {fakeEvent && <PretendNewEvent event={fakeEvent} onClose={() => setFakeEvent(null)} />}
        {fakeCard && <PretendPlaceCard name={name} address={own?.details.place} onClose={() => setFakeCard(false)} />}
        {reviews && place && <ReviewsSheet place={place} rating={stars} onClose={() => setReviews(false)} />}
        {rating && placeId && <RateOnePlace tripId={tripId} visit={{ placeId, name, when: itineraryWeekday(item.startsAt), visitedOn }} onClose={() => setRating(false)} />}
      </SafeAreaView>
    </Modal>
  );
}

/** The designed backup picture's icon for each kind of plan. */
const PLAN_ICONS: Partial<Record<string, SFSymbol>> = { flight: "airplane", ride: "car.fill", lodging: "bed.double.fill", dining: "fork.knife", teeTime: "flag.fill", other: "star.fill" };

/** Simulator-only pictures (Pretend Apple pieces), so the layout can be judged before the new build. */
const TEE_PICTURE = require("../../../assets/images/tee-box.jpg");
const STREET_PICTURE = require("../../../assets/images/fairway-palms.webp");

function Fact({ icon, text }: { icon: SFSymbol; text: string }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  return <View style={styles.fact}><SymbolView name={icon} size={15} tintColor={colors.maroon700} /><Text style={styles.factText}>{text}</Text></View>;
}

function Action({ icon, label, detail, onPress, disabled, danger, last }: { icon: SFSymbol; label: string; detail?: string; onPress: () => void; disabled?: boolean; danger?: boolean; last?: boolean }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const tint = danger ? colors.errorOnMaroon : colors.avatarGold;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={detail ? `${label}, ${detail}` : label} accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress}
      style={({ pressed }) => [styles.action, !last && styles.actionLine, pressed && { backgroundColor: "rgba(251,248,241,0.06)" }, disabled && { opacity: 0.5 }]}>
      <SymbolView name={icon} size={18} tintColor={tint} />
      <Text style={[styles.actionText, danger && styles.bad]} numberOfLines={1}>{label}</Text>
      {detail ? <Text style={styles.actionDetail} numberOfLines={1}>{detail}</Text> : null}
      {!danger && <SymbolView name="chevron.right" size={13} tintColor="rgba(251,248,241,0.45)" />}
    </Pressable>
  );
}

const createStyles = (colors: typeof defaultColors) => StyleSheet.create({
  dayHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginHorizontal: gutter, marginTop: 14, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: "rgba(214,184,121,0.35)" },
  step: { width: minTap, height: minTap, alignItems: "center", justifyContent: "center" },
  hidden: { opacity: 0 },
  weekday: { fontFamily: fonts.bold, fontSize: 22, color: colors.cream },
  date: { marginTop: 3, fontFamily: fonts.capsSemibold, fontSize: 13, letterSpacing: 0.3, color: colors.avatarGold },
  add: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, minHeight: 48, marginHorizontal: gutter, marginTop: 20, borderRadius: radius.pill, borderWidth: 1.5, borderColor: colors.avatarGold },
  addText: { fontFamily: fonts.capsBold, fontSize: 15, color: colors.avatarGold },
  status: { marginHorizontal: gutter, marginTop: 16, textAlign: "center" },
  muted: { fontFamily: fonts.regular, fontSize: 13, color: colors.boardInk },
  bad: { color: colors.errorOnMaroon },
  card: { marginHorizontal: gutter, marginTop: 16, padding: 14, gap: 6, borderRadius: radius.card, borderWidth: 1, borderColor: colors.boardBorderSoft, backgroundColor: colors.boardBottom },
  cardTitle: { fontFamily: fonts.bold, fontSize: 17, color: colors.cream },
  entry: { marginHorizontal: gutter, marginTop: 12 },
  type: { marginTop: 6, marginBottom: 12, paddingBottom: 6, fontFamily: fonts.bold, fontSize: 18, color: colors.cream, borderBottomWidth: 1, borderBottomColor: withAlpha(colors.cream, 0.35) },
  box: { gap: 4, paddingVertical: 10, paddingHorizontal: 14 },
  boxWhen: { flexDirection: "row", alignItems: "center", gap: 8, flexShrink: 1 },
  boxIcon: { width: 20, alignItems: "center" },
  boxTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 8, minHeight: 24 },
  boxTitle: { fontFamily: fonts.bold, fontSize: 17, color: colors.cream },
  tag: { alignSelf: "flex-end", fontFamily: fonts.bold, fontSize: 13, letterSpacing: 0.5, color: colors.tripPlayInk },
  live: { color: colors.tripLive },
  rsvp: { flexDirection: "row", gap: 6 },
  rsvpButton: { height: 24, paddingHorizontal: 10, borderRadius: radius.pill, borderWidth: 1.5, justifyContent: "center" },
  // Sit out / Decline = gold, Play / Accept = white; the picked one is solid with maroon text (owner 2026-11-30).
  sitOn: { backgroundColor: colors.goldBright, borderColor: colors.goldBright },
  playOn: { backgroundColor: colors.white, borderColor: colors.white },
  rsvpText: { fontFamily: fonts.bold, fontSize: 13 },
  dim: { opacity: 0.45 },
  page: { flex: 1, backgroundColor: colors.maroon900 },
  // Plan page (spec "Itinerary plan page with a picture"): picture top 35% (under the grab line), cream fact card over its edge, action list.
  picture: { marginTop: -GRABBER_SPACE, overflow: "hidden", backgroundColor: colors.maroon700 },
  pictureBlank: { alignItems: "center", justifyContent: "center" },
  credit: { position: "absolute", right: 10, bottom: 50, fontFamily: fonts.semibold, fontSize: 11, color: withAlpha(colors.white, 0.9), textShadowColor: withAlpha(colors.black, 0.6), textShadowRadius: 4 },
  pretend: { color: "#FFB340" },
  factCard: { marginHorizontal: gutter, marginTop: -40, padding: 16, gap: 8, borderRadius: radius.card, backgroundColor: colors.cream, shadowColor: colors.black, shadowOpacity: 0.3, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 6 },
  factKicker: { fontFamily: fonts.capsSemibold, fontSize: 12, letterSpacing: 0.6, textTransform: "uppercase", color: colors.maroon700 },
  factTitle: { fontFamily: fonts.bold, fontSize: 24, lineHeight: 29, color: colors.maroon900 },
  fact: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  factText: { flexShrink: 1, fontFamily: fonts.semibold, fontSize: 15, lineHeight: 20, color: colors.maroon900 },
  factMuted: { fontFamily: fonts.regular, fontSize: 13, color: colors.maroon700 },
  leg: { gap: 2, paddingTop: 6, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: "rgba(74,16,28,0.25)" },
  actions: { marginHorizontal: gutter, marginTop: 18, borderRadius: radius.card, borderWidth: 1, borderColor: colors.boardBorderSoft, backgroundColor: colors.boardBottom, overflow: "hidden" },
  action: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 52, paddingHorizontal: 14 },
  actionLine: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: withAlpha(colors.cream, 0.18) },
  actionText: { flex: 1, fontFamily: fonts.semibold, fontSize: 16, color: colors.cream },
  actionDetail: { fontFamily: fonts.regular, fontSize: 14, color: colors.boardInk },
  sheetTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: gutter, paddingTop: 14, minHeight: 56 },
  sheetKicker: { fontFamily: fonts.semibold, fontSize: 14, color: colors.boardInk },
  sheetTitle: { fontFamily: fonts.bold, fontSize: 22, color: colors.cream },
  legName: { flexDirection: "row", alignItems: "center", flexWrap: "wrap" },
  tile: { padding: 12, gap: 2, borderRadius: radius.control, borderWidth: 1, borderColor: colors.boardBorderSoft, backgroundColor: colors.boardBottom },
  tileLabel: { fontFamily: fonts.capsSemibold, fontSize: 11, letterSpacing: 0.6, color: colors.boardGold, textTransform: "uppercase" },
  tileValue: { fontFamily: fonts.semibold, fontSize: 16, color: colors.cream },
  sheetButton: { minHeight: 48, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.boardBorder, alignItems: "center", justifyContent: "center" },
  sheetButtonText: { fontFamily: fonts.bold, fontSize: 15, color: colors.cream },
  sheetButtonRow: { flexDirection: "row", gap: 8 },
  boxTopLine: { paddingBottom: 6, marginBottom: 2, borderBottomWidth: 1, borderBottomColor: withAlpha(colors.cream, 0.22) },
  boxTime: { flexShrink: 1, fontFamily: fonts.bold, fontSize: 16, color: colors.cream },
  boxDetail: { fontFamily: fonts.capsSemibold, fontSize: 13, color: colors.tripLabel },
  sit: { borderColor: colors.goldBright },
  play: { borderColor: colors.white },
  sitText: { color: colors.goldBright },
  playText: { color: colors.white },
  rsvpTextOn: { color: colors.maroon900 },
});

const defaultStyles = createStyles(defaultColors);
const modStyles = createStyles(maroonMastersColors as unknown as typeof defaultColors);
