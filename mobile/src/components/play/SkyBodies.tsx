import { useEffect, useMemo, useRef } from "react";
import { Animated, Easing, StyleSheet, View } from "react-native";
import { moonPhase, moonPosition, skyPosition } from "~/lib/astro.ts";
import { ALL_STARS } from "~/lib/starCatalog.ts";
import { moonVisibility, project, projectPeeking, starSize, starVisibility, type SkyView } from "~/lib/skyView.ts";
import type { Place } from "~/lib/sun.ts";
import { colors } from "~/lib/theme.ts";

/**
 * The real stars and moon on the Play box's earth sky (project_specs.md "Earth-sky simulator on the Play box", owner
 * 2026-12-08). Every star sits where it really is for this place and time and turns with the earth; the brightest show
 * first at dusk. The moon is in its real spot with its real phase. `cover` (0..1) = how much cloud hides them.
 */
export function RealStars({ when, place, sunElevation, view, width, cover, moving }: {
  when: Date; place: Place; sunElevation: number; view: SkyView; width: number; cover: number; moving: boolean;
}) {
  if (!width || sunElevation > -2 || cover >= 0.98) return null;
  const clear = 1 - cover;
  const dots = [];
  for (const star of ALL_STARS) {
    const seen = starVisibility(star.mag, sunElevation) * clear;
    if (seen <= 0.02) continue;
    const point = skyPosition(star.ra, star.dec, when, place);
    if (point.altitude < 0) continue;
    const { x, y } = project(point, view);
    if (x < -4 || x > width + 4 || y < -4 || y > view.horizonY) continue;
    dots.push({ key: star.name, x, y, size: starSize(star.mag), seen, twinkle: star.mag < 2.6 });
  }
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {dots.map(d => d.twinkle && moving
        ? <TwinkleDot key={d.key} x={d.x} y={d.y} size={d.size} seen={d.seen} />
        : <View key={d.key} style={[styles.star, { left: d.x - d.size / 2, top: d.y - d.size / 2, width: d.size, height: d.size, borderRadius: d.size, opacity: d.seen * 0.85 }]} />)}
    </View>
  );
}

/** A bright star that gently twinkles (each at its own pace). */
function TwinkleDot({ x, y, size, seen }: { x: number; y: number; size: number; seen: number }) {
  const glow = useRef(new Animated.Value(1)).current;
  const pace = useMemo(() => ({ period: 1400 + Math.random() * 2400, delay: Math.random() * 1500 }), []);
  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([
      Animated.delay(pace.delay),
      Animated.timing(glow, { toValue: 0.45, duration: pace.period / 2, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(glow, { toValue: 1, duration: pace.period / 2, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [glow, pace]);
  return (
    <Animated.View style={[styles.star, styles.bright, { left: x - size / 2, top: y - size / 2, width: size, height: size, borderRadius: size,
      opacity: Animated.multiply(glow, seen) }]} />
  );
}

const MOON = 20;

/**
 * The real moon: its spot in the sky and its phase. Drawn as a lit half + a squashed disc for the curved shadow line
 * (crescent → half → gibbous → full). `skyColor` paints its dark part so it reads like the sky by day. Hidden by cloud.
 */
export function RealMoon({ when, place, sunElevation, view, width, cover, skyColor }: {
  when: Date; place: Place; sunElevation: number; view: SkyView; width: number; cover: number; skyColor: string;
}) {
  if (!width) return null;
  const point = moonPosition(when, place);
  const seen = moonVisibility(point.altitude, sunElevation) * (1 - cover);
  if (seen <= 0.02) return null;
  // Moonrise on the right (east edge), moonset on the left (west edge); just past an edge it peeks in.
  const spot = projectPeeking(point, view, width, MOON);
  if (!spot || spot.y > view.horizonY + MOON / 2) return null;
  const { x, y } = spot;
  const { fraction, waxing } = moonPhase(when);
  const lit = "#f4f1e4";
  // Growing moons are lit on the right (seen from the northern half of the earth), shrinking ones on the left.
  const litLeft = !waxing;
  const curve = Math.abs(1 - 2 * fraction);
  return (
    <View pointerEvents="none" style={[styles.moonGlow, { left: x - MOON / 2, top: y - MOON / 2, opacity: seen, shadowOpacity: 0.25 + 0.6 * fraction }]}>
      <View style={[styles.moon, { backgroundColor: skyColor }]}>
        <View style={[styles.half, { backgroundColor: lit }, litLeft ? { left: 0 } : { right: 0 }]} />
        <View style={[styles.curve, { backgroundColor: fraction < 0.5 ? skyColor : lit, transform: [{ scaleX: curve }] }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  star: { position: "absolute", backgroundColor: colors.white },
  bright: { shadowColor: colors.white, shadowOpacity: 0.9, shadowRadius: 2, shadowOffset: { width: 0, height: 0 } },
  moonGlow: { position: "absolute", width: MOON, height: MOON, borderRadius: MOON / 2, shadowColor: "#f4f1e4", shadowRadius: 10, shadowOffset: { width: 0, height: 0 } },
  moon: { width: MOON, height: MOON, borderRadius: MOON / 2, overflow: "hidden" },
  half: { position: "absolute", top: 0, bottom: 0, width: MOON / 2 },
  curve: { position: "absolute", top: 0, left: 0, width: MOON, height: MOON, borderRadius: MOON / 2 },
});
