import { AppModal as Modal } from "~/components/AppModal.tsx";
import { useEffect, useState } from "react";
import { Alert, Linking, Platform, Pressable, RefreshControl, StyleSheet, Switch, TextInput, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { ScrollView } from "~/components/ScrollView.tsx";
import { SafeAreaView } from "react-native-safe-area-context";
import { SymbolView } from "expo-symbols";
import { LinearGradient } from "expo-linear-gradient";
import { PLACES_CREDIT } from "@/lib/platform/placeAreas";
import { distanceLabel, distanceMiles, mapsLink, PLACE_CATEGORIES, placeBadge, placeShortName, rankPlaces, type Place, type PlaceCategory } from "@/lib/platform/venuePlaces";
import { SheetClose } from "~/components/SheetClose.tsx";
import { Avatar } from "~/components/Avatar.tsx";
import { apiRaw } from "~/lib/api.ts";
import { placeCardReady, showApplePlaceCard } from "~/lib/applePlaceCard.ts";
import { PretendPlaceCard, usePretendApple } from "~/components/PretendApple.tsx";
import { useTripScroll } from "~/lib/tripScroll.ts";
import { colors as defaultColors, maroonMastersColors, fonts, gutter, lift, minTap, radius, withAlpha } from "~/lib/theme.ts";
import { useTripColors } from "~/lib/tripModContext.ts";

type Center = { latitude: number; longitude: number };
type Live = { status: "loading" } | { status: "no-destination" } | { status: "off" } | { status: "error" } | { status: "ok"; places: (Place & { savedByMe?: boolean })[]; pending: PlaceCategory[] };
const ICONS: Record<PlaceCategory, "fork.knife" | "mug" | "flag" | "cup.and.saucer" | "ticket"> = { food: "fork.knife", bars: "mug", golf: "flag", coffee: "cup.and.saucer", todo: "ticket" };
const DEFAULT_FILTERS = { location: "", miles: "", minimum: "", savedOnly: false, sort: "recommended" as "recommended" | "nearest" | "rating" };
const LIKER = 24; // liker avatar size
const toggle = (list: string[], id: string) => list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
const centerOf = (places: Place[]): Center | null => places.length ? { latitude: places.reduce((s, p) => s + p.latitude, 0) / places.length, longitude: places.reduce((s, p) => s + p.longitude, 0) / places.length } : null;

/**
 * The trip's Venue tab in the app (website VenuePlaces for a saved trip, project_specs.md Golf Trips part 2f): the trip's
 * recommended places from /api/golf-trips/<trip>/places — search, categories, filters, cards with distance, heart (saved
 * for the group), badge, Maroon Rating, Add to itinerary and Open in Maps (Apple Maps on iPhone). Same ranking and maths as
 * the website (lib/platform/venuePlaces.ts).
 */
export function TripVenue({ tripId, destination, center, onAddToItinerary, members = [], meId }: {
  tripId: string; destination: string; center: Center | null; onAddToItinerary?: (place: Place, done: () => void) => void;
  /** The trip's accepted members, to show who liked each place (avatars under the heart). */
  members?: VenueLiker[]; meId?: string;
}) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const [live, setLive] = useState<Live>({ status: "loading" });
  const tripScroll = useTripScroll(); // tucks the trip header away while scrolling down
  const [saved, setSaved] = useState<string[]>([]);
  // Who hearted each place (profile ids, earliest first). null = the server doesn't send it yet (venue_place_savers.sql
  // not run): the card keeps the old "Your group saved this" line.
  const [savers, setSavers] = useState<Record<string, string[]> | null>(null);
  const [added, setAdded] = useState<string[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [category, setCategory] = useState<PlaceCategory | null>(null);
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [filtering, setFiltering] = useState(false);

  const load = async () => {
    const reply = await apiRaw<{ status?: string; places?: (Place & { savedByMe?: boolean })[]; pending?: PlaceCategory[] }>(`/api/golf-trips/${encodeURIComponent(tripId)}/places`);
    if (reply.status === 503) return setLive({ status: "off" });
    if (reply.status !== 200 || !reply.body) return setLive({ status: "error" });
    if (reply.body.status === "no-destination") return setLive({ status: "no-destination" });
    setLive({ status: "ok", places: reply.body.places ?? [], pending: reply.body.pending ?? [] });
    setSaved((reply.body.places ?? []).filter((p) => p.savedByMe).map((p) => p.id));
    const list = reply.body.places ?? [];
    setSavers(list.some((p) => Array.isArray(p.savedBy)) ? Object.fromEntries(list.map((p) => [p.id, p.savedBy ?? []])) : null);
  };
  // My own heart adds / removes me from the place's likers straight away (and undoes it if saving fails).
  const setMine = (placeId: string, on: boolean) => {
    if (!meId) return;
    setSavers((map) => {
      if (!map) return map;
      const rest = (map[placeId] ?? []).filter((id) => id !== meId);
      return { ...map, [placeId]: on ? [...rest, meId] : rest };
    });
  };
  useEffect(() => { void load(); }, [tripId]); // eslint-disable-line react-hooks/exhaustive-deps -- loads once per trip

  // The heart answers at once and saves in the background; if saving fails it flips back.
  const save = (place: Place) => {
    const on = !saved.includes(place.id);
    setSaved((list) => toggle(list, place.id));
    setMine(place.id, on);
    void apiRaw<{ ok?: boolean }>(`/api/golf-trips/${encodeURIComponent(tripId)}/places/${place.id}`, { method: "PUT", body: { saved: on } })
      .then((r) => { if (r.status !== 200) { setSaved((list) => on ? list.filter((id) => id !== place.id) : [...list, place.id]); setMine(place.id, !on); } });
  };
  const add = (place: Place) => onAddToItinerary?.(place, () => {
    setAdded((list) => list.includes(place.id) ? list : [...list, place.id]);
    void apiRaw(`/api/golf-trips/${encodeURIComponent(tripId)}/places/${place.id}`, { method: "POST" }); // only counts "Added by N trips"
  });

  const places = live.status === "ok" ? live.places : [];
  const origin = places.find((p) => p.id === filters.location) ?? center ?? centerOf(places) ?? { latitude: 0, longitude: 0 };
  const placeName = destination.split(",").slice(0, 2).join(",").trim() || "Destination TBD";
  const term = query.trim().toLowerCase();
  const active = category !== null || JSON.stringify(filters) !== JSON.stringify(DEFAULT_FILTERS);
  const shown = rankPlaces(places.map((p) => ({ ...p, savedByGroup: p.savedByGroup || saved.includes(p.id) })), origin).filter((p) => (!category || p.category === category)
    && (!term || `${p.name} ${p.detail ?? ""}`.toLowerCase().includes(term))
    && (!filters.miles || distanceMiles(origin, p) <= Number(filters.miles))
    && (!filters.minimum || ((p.ratingCount ?? 0) > 0 && (p.ratingAverage ?? 0) / 2 >= Number(filters.minimum)))
    && (!filters.savedOnly || p.savedByGroup));
  if (filters.sort === "nearest") shown.sort((a, b) => distanceMiles(origin, a) - distanceMiles(origin, b));
  if (filters.sort === "rating") shown.sort((a, b) => ((b.ratingCount ?? 0) > 0 ? b.ratingAverage ?? 0 : -1) - ((a.ratingCount ?? 0) > 0 ? a.ratingAverage ?? 0 : -1));
  const everythingPending = live.status === "ok" && places.length === 0 && live.pending.length === PLACE_CATEGORIES.length;

  const body = live.status === "no-destination" ? <Message title="No destination yet" text="Once the organizer sets where the trip is, places to eat, drink and play show up here." />
    : live.status === "off" ? <Message title="Places are coming soon" text="Recommended spots for this trip will show up here." />
    : live.status === "error" ? <Message title="Couldn't load places" text="Check your connection and pull down to try again." />
    : live.status === "loading" ? <Message title="Loading places…" text="" />
    : shown.length === 0 ? (everythingPending && !term && !active ? <Message title="Finding places" text="We're gathering spots near your trip. They'll be here within a day." />
      : <Message title="No places found" text={active ? "Try a wider distance or reset your filters." : "Try another name."} />)
    : shown.map((p) => <VenuePlaceCard key={p.id} place={p} origin={origin} saved={saved.includes(p.id)} added={added.includes(p.id)}
      likers={savers ? (savers[p.id] ?? []).map((id) => members.find((m) => m.profileId === id)).filter((m): m is VenueLiker => !!m) : null}
      onSave={() => save(p)} onAdd={onAddToItinerary ? () => add(p) : undefined} />);

  return (
    <ScrollView onScroll={tripScroll} scrollEventThrottle={16} contentContainerStyle={{ paddingBottom: 48, gap: 12 }} keyboardShouldPersistTaps="handled"
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={async () => { setRefreshing(true); await load(); setRefreshing(false); }} tintColor={colors.goldBright} />}>
      <View style={styles.searchRow}>
        <View style={styles.searchBar}>
          <SymbolView name="magnifyingglass" size={18} tintColor={colors.avatarGold} />
          <TextInput value={query} onChangeText={setQuery} placeholder={`Search places in ${placeName}`} placeholderTextColor="rgba(251,248,241,0.55)" style={styles.search} accessibilityLabel={`Search places in ${placeName}`} />
          <View style={styles.searchPlace}><SymbolView name="mappin.and.ellipse" size={12} tintColor={colors.page} /><Text style={styles.searchPlaceText} numberOfLines={1}>{placeName.split(",")[0]}</Text></View>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Filter places" onPress={() => setFiltering(true)} style={[styles.filter, active && styles.filterOn]}>
          <SymbolView name="slider.horizontal.3" size={20} tintColor={active ? colors.page : colors.avatarGold} />
        </Pressable>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 14, paddingHorizontal: gutter }} accessibilityLabel="Categories">
        {PLACE_CATEGORIES.map(({ key, label }) => <Pressable key={key} accessibilityRole="button" accessibilityState={{ selected: category === key }} onPress={() => setCategory(category === key ? null : key)} style={styles.category}>
          <View style={[styles.circle, category === key && styles.circleOn]}><SymbolView name={ICONS[key]} size={22} tintColor={colors.avatarGold} /></View>
          <Text style={styles.categoryLabel} numberOfLines={2}>{label}</Text>
        </Pressable>)}
      </ScrollView>
      <View>{body}</View>
      <Text style={styles.credit}>{PLACES_CREDIT}</Text>
      {filtering && <Filters places={places} placeName={placeName} filters={filters} category={category} onClose={() => setFiltering(false)}
        onApply={(f, c) => { setFilters(f); setCategory(c); setFiltering(false); }} />}
    </ScrollView>
  );
}

/**
 * One place on the Venue tab (picture, heart, name/address/detail, badge, Balata Rating box, Add to itinerary + Open in Maps).
 * Also shown in Building blocks → "Venue place card" with conditionals, so keep it free of loading/saving logic.
 * `likers`: group members who liked it, shown as avatars under the heart (replaces "Your group saved this");
 * null = not known yet, so the old line stays.
 */
/** Apple's place card for a Venue place; if Apple doesn't know the spot, say so and open Maps instead. */
function openPlaceCard(p: Place) {
  void showApplePlaceCard(p.name, p).then((result) => {
    if (result === "shown") return;
    const open = () => void Linking.openURL(mapsLink(p, true));
    if (result === "notFound") Alert.alert("Not in Apple Maps", "Apple Maps doesn't know this spot. Opening Maps instead.", [{ text: "OK", onPress: open }]);
    else open();
  });
}

export function VenuePlaceCard({ place: p, origin, saved, added, likers = null, onSave, onAdd }: {
  place: Place; origin: Center; saved: boolean; added: boolean; likers?: VenueLiker[] | null; onSave: () => void; onAdd?: () => void;
}) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const [reviewsOpen, setReviewsOpen] = useState(false);
  // Trip simulator "Pretend Apple pieces": a drawn copy of Apple's place card on builds without the real one.
  const pretendCard = usePretendApple() && !placeCardReady;
  const [fakeCard, setFakeCard] = useState(false);
  const appleInfo = placeCardReady || pretendCard;
  // "Your group saved this" is gone (owner 2026-11-30): who liked it shows as avatars under the heart instead.
  const badge = placeBadge({ ...p, savedByGroup: false });
  const rating = (p.ratingCount ?? 0) > 0 && Number.isFinite(p.ratingAverage) ? Math.round(Math.max(0, Math.min(5, p.ratingAverage! / 2)) * 10) / 10 : null;
  return <View style={styles.card} accessibilityLabel={p.name}>
    {reviewsOpen && <ReviewsSheet place={p} rating={rating} onClose={() => setReviewsOpen(false)} />}
    {/* Rounded like our boxes (radius.card) with a little depth: a soft shadow + the lifted boxes' tight shadow under it.
        Shadows only draw outside views that don't clip, so the two shadow views wrap the clipping picture. */}
    <View style={[styles.pictureShell, styles.pictureShadow]}><View style={[styles.pictureShell, lift.tightShadow]}>
    <View style={styles.picture}>
      <LinearGradient pointerEvents="none" colors={colors === defaultColors ? [colors.control, colors.tripTileTop, colors.tripTileLow] : ["#7a2a3e", "#4a1525", "#2b0a14"]} locations={[0, 0.6, 1]} start={{ x: 0.3, y: 0 }} end={{ x: 0.7, y: 1 }} style={StyleSheet.absoluteFill} />
      <SymbolView name={ICONS[p.category]} size={40} tintColor="rgba(251,248,241,0.55)" />
      <Text style={styles.distance}>{distanceLabel(distanceMiles(origin, p))}</Text>
      <Pressable accessibilityRole="button" accessibilityState={{ selected: saved }} accessibilityLabel={saved ? `Unsave ${p.name}` : `Save ${p.name}`} onPress={onSave} hitSlop={4} style={styles.heart}>
        <SymbolView name={saved ? "heart.fill" : "heart"} size={18} tintColor={colors === defaultColors ? colors.control : "#7a2a3e"} />
      </Pressable>
      {likers && likers.length > 0 && <LikedBy likers={likers} />}
    </View>
    </View></View>
    <View style={styles.details}>
      {/* Always the same height (owner 2026-11-30): every line is one row, the name is cut to its main words. */}
      <View style={styles.text}>
        <Text style={styles.cardName} numberOfLines={1}>{placeShortName(p.name)}</Text>
        {p.address && <View style={[styles.lineRow, { marginTop: -2 }]}><SymbolView name="mappin.and.ellipse" size={12} tintColor="rgba(251,248,241,0.7)" /><Text style={[styles.cardLine, { flex: 1 }]} numberOfLines={1}>{p.address}</Text></View>}
        {p.detail && <Text style={styles.cardLine} numberOfLines={1}>{p.detail}</Text>}
        {badge && badge !== "Ranked highly by Balata users" && <Text style={styles.badge} numberOfLines={1}>{badge}</Text>}
      </View>
      <Pressable accessibilityRole="button" accessibilityHint="Opens reviews" onPress={() => setReviewsOpen(true)} style={({ pressed }) => [styles.rating, pressed && { opacity: 0.8 }]}
        accessibilityLabel={rating === null ? "Balata Rating: not yet rated" : `Balata Rating: ${rating.toFixed(1)} out of 5 stars`}>
        <Text style={styles.ratingLabel}>Balata Rating</Text>
        <Stars rating={rating} size={15} />
        <Text style={[styles.ratingValue, rating === null && styles.noReviews]}>{rating === null ? "No Reviews" : rating.toFixed(1)}</Text>
      </Pressable>
    </View>
    <View style={styles.actions}>
      {onAdd && <Pressable accessibilityRole="button" accessibilityState={{ selected: added }} onPress={onAdd} style={({ pressed }) => [styles.addButton, added && styles.added, pressed && { opacity: 0.8 }]}>
        <SymbolView name={added ? "checkmark" : "plus"} size={15} weight="semibold" tintColor={colors.avatarGold} /><Text style={styles.addText}>{added ? "Added" : "Add to itinerary"}</Text></Pressable>}
      {/* Apple's own place card in the app when this phone can (spec "Golf Trip Home, Apple look", Phase 4), else Open in Maps. */}
      <Pressable accessibilityRole={appleInfo ? "button" : "link"} onPress={() => pretendCard ? setFakeCard(true) : placeCardReady ? openPlaceCard(p) : void Linking.openURL(mapsLink(p, Platform.OS === "ios"))} style={({ pressed }) => [styles.mapsButton, pressed && { opacity: 0.8 }]}>
        <SymbolView name={appleInfo ? "info.circle" : "location"} size={15} tintColor={colors.avatarGold} /><Text style={styles.mapsText}>{appleInfo ? "Apple Maps info" : "Open in Maps"}</Text></Pressable>
      {fakeCard && <PretendPlaceCard name={p.name} address={p.address} onClose={() => setFakeCard(false)} />}
    </View>
  </View>;
}

export type VenueLiker = { profileId: string; name: string; photoUrl?: string | null };

/** Under the heart: up to 3 overlapping avatars of the people in the group who liked it, then "+N" for the rest. */
function LikedBy({ likers }: { likers: VenueLiker[] }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const shown = likers.slice(0, 3), extra = likers.length - shown.length;
  const names = likers.map((l) => l.name);
  const label = names.length <= 3 ? names.join(", ") : `${names.slice(0, 3).join(", ")} and ${extra} more`;
  return <View style={styles.likers} accessible accessibilityLabel={`Liked by ${label}`}>
    {shown.map((l, i) => <View key={l.profileId} style={[styles.likerRing, i > 0 && styles.likerOverlap, { zIndex: shown.length - i }]}>
      <Avatar name={l.name} photoUrl={l.photoUrl} size={LIKER} />
    </View>)}
    {extra > 0 && <View style={[styles.likerRing, styles.likerOverlap, styles.likerMore]}><Text style={styles.likerMoreText}>+{extra}</Text></View>}
  </View>;
}

function Stars({ rating, size }: { rating: number | null; size: number }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  return <View style={styles.stars}>{[0, 1, 2, 3, 4].map((i) => <SymbolView key={i} name={(rating ?? 0) - i >= 0.5 ? "star.fill" : "star"} size={size}
    tintColor={(rating ?? 0) - i >= 0.5 ? colors.avatarGold : withAlpha(colors.avatarGold, 0.45)} />)}</View>;
}

/**
 * The 50% slide-up from a place's Balata Rating box: "Leave a review" at the top, the place's reviews under it.
 * Leave a review isn't built yet (owner 2026-11-30: next step), and we only store star ratings so far, so the list shows
 * the overall rating and count.
 */
export function ReviewsSheet({ place, rating, onClose }: { place: Place; rating: number | null; onClose: () => void }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const count = place.ratingCount ?? 0;
  return (
    <Modal visible animationType="slide" presentationStyle="pageSheet" heightRatio={0.5} onRequestClose={onClose}>
      <View style={styles.page}>
        <View style={styles.sheetTop}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={styles.sheetTitle} numberOfLines={1}>Reviews</Text>
            <Text style={styles.line} numberOfLines={1}>{place.name}</Text>
          </View>
          <SheetClose onPress={onClose} />
        </View>
        <ScrollView contentContainerStyle={{ padding: gutter, gap: 16 }}>
          <Pressable accessibilityRole="button" onPress={() => {}} style={({ pressed }) => [styles.addButton, pressed && { opacity: 0.8 }]}>
            <SymbolView name="square.and.pencil" size={15} weight="semibold" tintColor={colors.avatarGold} /><Text style={styles.addText}>Leave a review</Text>
          </Pressable>
          <Text style={styles.label}>Reviews</Text>
          {rating === null
            ? <Text style={styles.line}>No reviews yet. Be the first to leave one.</Text>
            : <View style={styles.reviewSummary}>
              <Text style={styles.reviewAverage}>{rating.toFixed(1)}</Text>
              <View style={{ gap: 4 }}>
                <Stars rating={rating} size={18} />
                <Text style={styles.line}>{count} {count === 1 ? "review" : "reviews"}</Text>
              </View>
            </View>}
        </ScrollView>
      </View>
    </Modal>
  );
}

function Filters({ places, placeName, filters, category, onApply, onClose }: { places: Place[]; placeName: string; filters: typeof DEFAULT_FILTERS; category: PlaceCategory | null; onApply: (f: typeof DEFAULT_FILTERS, c: PlaceCategory | null) => void; onClose: () => void }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  const [draft, setDraft] = useState(filters);
  const [cat, setCat] = useState(category);
  const chips = <T extends string>(items: [T, string][], value: T, set: (v: T) => void) => <View style={styles.chips}>
    {items.map(([v, label]) => <Pressable key={v || "any"} accessibilityRole="radio" accessibilityState={{ checked: value === v }} onPress={() => set(v)} style={[styles.chip, value === v && styles.chipOn]}>
      <Text style={[styles.chipText, value === v && styles.chipTextOn]}>{label}</Text></Pressable>)}
  </View>;
  return (
    <Modal visible animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={styles.page} edges={["bottom"]}>
        <View style={styles.sheetTop}><Text style={styles.sheetTitle}>Filters</Text></View>
        <ScrollView contentContainerStyle={{ padding: gutter, gap: 16 }} keyboardShouldPersistTaps="handled">
          <Text style={styles.label}>Location</Text>
          {chips<string>([["", `Trip area · ${placeName.split(",")[0]}`], ...places.slice(0, 12).map((p): [string, string] => [p.id, `Near ${p.name}`])], draft.location, (location) => setDraft({ ...draft, location }))}
          <Text style={styles.label}>Within miles</Text>
          <TextInput value={draft.miles} onChangeText={(miles) => setDraft({ ...draft, miles: miles.replace(/[^0-9.]/g, "") })} placeholder="Any distance" placeholderTextColor={colors.searchFaint} keyboardType="decimal-pad" style={styles.search} accessibilityLabel="Within miles" />
          <Text style={styles.line}>Straight-line distance from your selected location, using places available for this trip.</Text>
          <Text style={styles.label}>Category</Text>
          {chips<string>([["", "All"], ...PLACE_CATEGORIES.map((c): [string, string] => [c.key, c.label])], cat ?? "", (v) => setCat((v || null) as PlaceCategory | null))}
          <Text style={styles.label}>Minimum Balata Rating</Text>
          {chips<string>([["", "Any"], ...[3, 3.5, 4, 4.5].map((n): [string, string] => [String(n), `${n.toFixed(1)}+`])], draft.minimum, (minimum) => setDraft({ ...draft, minimum }))}
          <View style={styles.switchRow}><Text style={styles.switchLabel}>Saved by our group</Text><Switch value={draft.savedOnly} onValueChange={(savedOnly) => setDraft({ ...draft, savedOnly })} trackColor={{ true: colors.goldBright }} /></View>
          <Text style={styles.label}>Sort by</Text>
          {chips<typeof draft.sort>([["recommended", "Recommended"], ["nearest", "Nearest"], ["rating", "Highest rating"]], draft.sort, (sort) => setDraft({ ...draft, sort }))}
        </ScrollView>
        <View style={styles.footer}>
          <Pressable accessibilityRole="button" onPress={() => { setDraft(DEFAULT_FILTERS); setCat(null); }} style={styles.mapsButton}><Text style={styles.mapsText}>Reset</Text></Pressable>
          <Pressable accessibilityRole="button" onPress={() => onApply(draft, cat)} style={styles.addButton}><Text style={styles.addText}>Apply filters</Text></Pressable>
        </View>
      </SafeAreaView>
    </Modal>
  );
}

function Message({ title, text }: { title: string; text: string }) {
  const colors = useTripColors();
  const styles = colors === defaultColors ? defaultStyles : modStyles;
  return <View style={styles.message}><Text style={styles.name}>{title}</Text>{!!text && <Text style={[styles.line, { textAlign: "center" }]}>{text}</Text>}</View>;
}

const createStyles = (colors: typeof defaultColors) => StyleSheet.create({
  searchRow: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: gutter, marginTop: 14 },
  search: { flex: 1, minWidth: 0, minHeight: 44, color: colors.cream, fontFamily: fonts.semibold, fontSize: 15 },
  filter: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, borderColor: colors.avatarGold, alignItems: "center", justifyContent: "center" },
  filterOn: { backgroundColor: colors.avatarGold, borderColor: colors.avatarGold },
  category: { width: 64, alignItems: "center", gap: 5 },
  circle: { width: 48, height: 48, borderRadius: 24, borderWidth: 1, borderColor: colors.avatarGold, alignItems: "center", justifyContent: "center" },
  circleOn: { borderWidth: 3 },
  categoryLabel: { fontFamily: fonts.semibold, fontSize: 11, lineHeight: 13, color: withAlpha(colors.cream, 0.85), textAlign: "center" },
  // The picture runs edge to edge and starts each card, so it separates one place from the next (no divider lines).
  card: { paddingBottom: 30 },
  picture: { height: 90, borderRadius: radius.card, overflow: "hidden", alignItems: "center", justifyContent: "center" },
  pictureShell: { borderRadius: radius.card, backgroundColor: colors === defaultColors ? colors.tripTileLow : "#2b0a14" },
  pictureShadow: { shadowColor: colors.black, shadowOpacity: 0.35, shadowRadius: 8, shadowOffset: { width: 0, height: 5 }, elevation: 6 },
  distance: { position: "absolute", left: gutter, bottom: 10, paddingVertical: 5, paddingHorizontal: 10, borderRadius: radius.pill, overflow: "hidden", backgroundColor: withAlpha(colors.cream, 0.92), fontFamily: fonts.bold, fontSize: 12, color: colors.page },
  heart: { position: "absolute", right: gutter, top: 10, width: 36, height: 36, borderRadius: 18, backgroundColor: withAlpha(colors.cream, 0.92), alignItems: "center", justifyContent: "center" },
  name: { fontFamily: fonts.bold, fontSize: 18, color: colors.cream },
  line: { fontFamily: fonts.semibold, fontSize: 13, lineHeight: 17, color: withAlpha(colors.cream, 0.7) },
  // The place card's name, address and type / $$$ line: 2px smaller than `name` / `line`, address tucked up under the name.
  // Fixed: name 20 + address 14 (tucked up 2) + type 14 + badge 16 + gaps = 68, so every card is the same height.
  text: { flex: 1, minWidth: 0, gap: 2, height: 68, overflow: "hidden" },
  cardName: { fontFamily: fonts.bold, fontSize: 16, lineHeight: 20, color: colors.cream },
  cardLine: { fontFamily: fonts.semibold, fontSize: 11, lineHeight: 14, color: withAlpha(colors.cream, 0.7) },
  badge: { marginTop: 2, fontFamily: fonts.bold, fontSize: 11, lineHeight: 14, letterSpacing: 0.3, color: colors.avatarGold },
  stars: { flexDirection: "row", gap: 2 },
  actions: { flexDirection: "row", gap: 8, marginTop: 7, paddingHorizontal: gutter },
  addButton: { flex: 1, minHeight: 42, flexDirection: "row", gap: 6, borderRadius: radius.control, borderWidth: 1, borderColor: withAlpha(colors.avatarGold, 0.5), backgroundColor: colors.page, alignItems: "center", justifyContent: "center", paddingHorizontal: 10 },
  added: { opacity: 0.75 },
  addText: { fontFamily: fonts.bold, fontSize: 14, color: colors.avatarGold },
  mapsButton: { flex: 1, minHeight: 42, flexDirection: "row", gap: 6, borderRadius: radius.control, borderWidth: 1, borderColor: colors.avatarGold, alignItems: "center", justifyContent: "center", paddingHorizontal: 10 },
  mapsText: { fontFamily: fonts.bold, fontSize: 14, color: colors.avatarGold },
  message: { alignItems: "center", gap: 6, paddingVertical: 32, paddingHorizontal: gutter },
  credit: { textAlign: "center", fontFamily: fonts.regular, fontSize: 11, color: colors.boardInk },
  page: { flex: 1, backgroundColor: colors.page },
  sheetTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: gutter, paddingTop: 14, minHeight: 56 },
  sheetTitle: { fontFamily: fonts.bold, fontSize: 20, color: colors.cream },
  label: { fontFamily: fonts.semibold, fontSize: 11, letterSpacing: 0.6, color: colors.boardGold, textTransform: "uppercase" },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { minHeight: 34, paddingHorizontal: 12, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.boardBorderSoft, justifyContent: "center" },
  chipOn: { backgroundColor: colors.goldBright, borderColor: colors.goldBright },
  chipText: { fontFamily: fonts.semibold, fontSize: 13, color: colors.cream },
  chipTextOn: { color: colors.page },
  switchRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  switchLabel: { fontFamily: fonts.semibold, fontSize: 15, color: colors.cream },
  footer: { flexDirection: "row", gap: 10, padding: gutter },
  searchBar: { flex: 1, minHeight: 46, flexDirection: "row", alignItems: "center", gap: 10, paddingLeft: 14, paddingRight: 6, borderRadius: radius.pill, borderWidth: 1, borderColor: withAlpha(colors.gold, 0.35), backgroundColor: colors.tripFillStrong },
  searchPlace: { flexDirection: "row", alignItems: "center", gap: 4, maxWidth: 120, paddingVertical: 6, paddingHorizontal: 10, borderRadius: radius.pill, backgroundColor: colors.avatarGold },
  searchPlaceText: { flexShrink: 1, fontFamily: fonts.bold, fontSize: 12, color: colors.page },
  details: { flexDirection: "row", alignItems: "flex-start", gap: 10, paddingTop: 8, paddingHorizontal: gutter },
  lineRow: { flexDirection: "row", alignItems: "center", gap: 5 },
  rating: { alignItems: "flex-end", gap: 3, paddingTop: 2 },
  // Under the heart (heart: top 10, 36 tall). Each avatar sits in a thin ring of the picture's maroon so the overlaps read.
  likers: { position: "absolute", right: gutter, top: 52, flexDirection: "row" },
  likerRing: { borderRadius: (LIKER + 3) / 2, borderWidth: 1.5, borderColor: colors === defaultColors ? colors.tripTileTop : "#4a1525" },
  likerOverlap: { marginLeft: -9 },
  likerMore: { width: LIKER + 3, height: LIKER + 3, alignItems: "center", justifyContent: "center", backgroundColor: withAlpha(colors.cream, 0.92) },
  likerMoreText: { fontFamily: fonts.bold, fontSize: 11, color: colors.page },
  ratingLabel: { fontFamily: fonts.bold, fontSize: 11, color: colors.avatarGold },
  ratingValue: { fontFamily: fonts.bold, fontSize: 14, color: colors.avatarGold, fontVariant: ["tabular-nums"] },
  reviewSummary: { flexDirection: "row", alignItems: "center", gap: 14 },
  reviewAverage: { fontFamily: fonts.bold, fontSize: 40, color: colors.cream, fontVariant: ["tabular-nums"] },
  noReviews: { fontSize: 11 }, // same size as the "Balata Rating" label (11): 11pt is the smallest text in the app
});

const defaultStyles = createStyles(defaultColors);
const modStyles = createStyles(maroonMastersColors as unknown as typeof defaultColors);
