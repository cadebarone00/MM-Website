import { useEffect, useMemo, useRef, useState } from "react";
import { Animated, Easing, StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { cloudSpeed } from "~/lib/weatherScene.ts";

/**
 * The moving parts of the live sky (project_specs.md "Live sky + real weather on the Play box", part A, owner 2026-12-08):
 * clouds that are different every time and drift (near ones faster), stars scattered fresh that twinkle, and the odd
 * shooting star. `paused` (tab not showing) stops motion where it is; `still` (Reduce Motion) never moves at all.
 */

type Puff = { x: number; y: number; w: number; h: number };
type Cloud = { y: number; x0: number; w: number; h: number; puffs: Puff[]; phase: number; near: boolean; alpha: number };

/** A random cloud: a flat base with 3–5 rounded puffs on top. Sizes are in points. */
function makeCloud(near: boolean, top: number, bottom: number): Cloud {
  const scale = near ? 1 : 0.62;
  const w = (95 + Math.random() * 85) * scale;
  const h = w * (0.34 + Math.random() * 0.12);
  const count = 3 + Math.floor(Math.random() * 3);
  const puffs: Puff[] = [{ x: 0, y: h * 0.45, w, h: h * 0.55 }];
  for (let i = 0; i < count; i++) {
    const pw = w * (0.3 + Math.random() * 0.25);
    const px = (w - pw) * (i / Math.max(1, count - 1)) * (0.85 + Math.random() * 0.15);
    const ph = pw * (0.75 + Math.random() * 0.3);
    puffs.push({ x: px, y: h - ph * 0.85 - h * 0.15 * Math.random(), w: pw, h: ph });
  }
  return { y: top + Math.random() * Math.max(1, bottom - top), x0: Math.random(), w, h, puffs, phase: Math.random(), near, alpha: near ? 0.95 : 0.75 };
}

export function LiveClouds({ amount, wind, depth = 0, mph = 6, lit, shade, opacity, width, horizonY, paused, still }: {
  /** 0 = clear .. 1 = overcast. */
  amount: number;
  /** -1 .. 1: sideways drift (negative = moving left). */
  wind: number;
  /** -1 .. 1: drift along the view (+ = away from you toward the horizon, - = toward you). */
  depth?: number;
  /** Wind speed: how fast the clouds move (cloudSpeed). */
  mph?: number;
  lit: string; shade: string; opacity: number; width: number; horizonY: number; paused: boolean; still: boolean;
}) {
  const clouds = useMemo(() => {
    if (!width || amount <= 0.02) return [];
    const far = Math.round(1 + amount * 6);
    const near = Math.round(amount * 6);
    return [
      ...Array.from({ length: far }, () => makeCloud(false, horizonY * 0.45, horizonY * 0.82)),
      ...Array.from({ length: near }, () => makeCloud(true, horizonY * 0.02, horizonY * 0.5)),
    ];
  }, [Math.round(amount * 10), width > 0, Math.round(horizonY)]);
  // Speed comes straight from the wind (cloudSpeed): calm barely creeps, gusty is quick. When the wind blows mostly toward /
  // away from you, clouds travel along the view instead (shrinking into the horizon, or growing as they come over you).
  const alongView = Math.abs(depth) > Math.abs(wind);
  const dir = wind < 0 ? -1 : 1;
  return (
    <>
      {clouds.map((cloud, i) => (
        <DriftingCloud key={i} cloud={cloud} width={width} horizonY={horizonY} speed={cloudSpeed(mph, cloud.near)} dir={dir}
          along={alongView ? (depth > 0 ? "away" : "toward") : null} side={wind} paused={paused} still={still}
          lit={lit} shade={shade} opacity={opacity * cloud.alpha} />
      ))}
      {/* Overcast: a grey veil over the whole sky, growing as the clouds close in. */}
      {amount > 0.6 && <View style={[styles.veil, { height: horizonY + 4, backgroundColor: shade, opacity: (amount - 0.6) * 1.6 * opacity }]} />}
    </>
  );
}

function DriftingCloud({ cloud, width, horizonY, speed, dir, along, side, paused, still, lit, shade, opacity }: {
  cloud: Cloud; width: number; horizonY: number; speed: number; dir: number;
  /** null = sideways across the sky; "away" / "toward" = along the view. */
  along: "away" | "toward" | null;
  /** Sideways part of the wind while travelling along the view (a slight sideways slide). */
  side: number;
  paused: boolean; still: boolean; lit: string; shade: string; opacity: number;
}) {
  const progress = useRef(new Animated.Value(cloud.phase)).current;
  const phase = useRef(cloud.phase);
  // Along the view a cloud travels from overhead to the horizon (or back), a shorter trip than crossing the sky.
  const travel = along ? horizonY * 1.4 : width + cloud.w * 2;
  const duration = (travel / speed) * 1000;
  useEffect(() => {
    if (paused || still) return;
    let loop: Animated.CompositeAnimation | null = null;
    const first = Animated.timing(progress, { toValue: 1, duration: duration * (1 - phase.current), easing: Easing.linear, useNativeDriver: true });
    first.start(({ finished }) => {
      if (!finished) return;
      progress.setValue(0);
      loop = Animated.loop(Animated.timing(progress, { toValue: 1, duration, easing: Easing.linear, useNativeDriver: true }));
      loop.start();
    });
    return () => {
      first.stop();
      loop?.stop();
      progress.stopAnimation(v => { phase.current = v; });
    };
  }, [paused, still, duration, progress]);
  let motion;
  if (along) {
    // Away: starts big overhead (off the top), sinks toward the horizon getting smaller and fainter. Toward: the reverse.
    // p = how far toward the horizon (0 overhead .. 1 at the horizon).
    const p = progress.interpolate({ inputRange: [0, 1], outputRange: along === "away" ? [0, 1] : [1, 0] });
    const startX = cloud.x0 * width - cloud.w / 2;
    motion = {
      top: 0, left: 0,
      opacity: p.interpolate({ inputRange: [0, 0.08, 0.75, 1], outputRange: [0, opacity, opacity, 0] }),
      transform: [
        { translateX: p.interpolate({ inputRange: [0, 1], outputRange: [startX - side * width * 0.25, startX + side * width * 0.25] }) },
        { translateY: p.interpolate({ inputRange: [0, 1], outputRange: [-cloud.h * 1.2, horizonY * 0.82 - cloud.h * 0.5] }) },
        { scale: p.interpolate({ inputRange: [0, 1], outputRange: [1.5, 0.28] }) },
      ],
    };
  } else {
    const x = progress.interpolate({ inputRange: [0, 1], outputRange: dir < 0 ? [width + cloud.w, -cloud.w] : [-cloud.w, width + cloud.w] });
    motion = { top: cloud.y, opacity, transform: [{ translateX: x }] };
  }
  return (
    <Animated.View style={[styles.cloud, { width: cloud.w, height: cloud.h }, motion]}>
      {cloud.puffs.map((p, i) => (
        <View key={i} style={[styles.puff, { left: p.x, top: p.y, width: p.w, height: p.h, borderRadius: p.h / 2, backgroundColor: lit, shadowColor: lit }]}>
          {/* Shaded belly: the lower part of each puff is darker. */}
          <LinearGradient colors={[`${lit}00`, shade]} locations={[0.45, 1]} style={[StyleSheet.absoluteFill, { borderRadius: p.h / 2 }]} />
        </View>
      ))}
    </Animated.View>
  );
}

type Star = { x: number; y: number; size: number; base: number; period: number; delay: number };

export function LiveStars({ amount, width, horizonY, paused, still }: { amount: number; width: number; horizonY: number; paused: boolean; still: boolean }) {
  // Scattered fresh each time the sky is drawn.
  const stars = useMemo<Star[]>(() => Array.from({ length: 48 }, () => {
    const big = Math.random();
    return { x: Math.random(), y: Math.random() * 0.8, size: big > 0.9 ? 2.2 : big > 0.55 ? 1.5 : 1, base: 0.45 + Math.random() * 0.55, period: 1200 + Math.random() * 2600, delay: Math.random() * 2000 };
  }), []);
  if (amount <= 0.01 || !width) return null;
  return (
    <View pointerEvents="none" style={[styles.veil, { height: horizonY, opacity: amount }]}>
      {stars.map((s, i) => <TwinkleStar key={i} star={s} width={width} horizonY={horizonY} moving={!paused && !still} />)}
      {!paused && !still && amount > 0.5 && <ShootingStar width={width} horizonY={horizonY} />}
    </View>
  );
}

function TwinkleStar({ star, width, horizonY, moving }: { star: Star; width: number; horizonY: number; moving: boolean }) {
  const glow = useRef(new Animated.Value(star.base)).current;
  useEffect(() => {
    if (!moving) return;
    const loop = Animated.loop(Animated.sequence([
      Animated.delay(star.delay),
      Animated.timing(glow, { toValue: star.base * 0.3, duration: star.period / 2, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(glow, { toValue: star.base, duration: star.period / 2, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [moving, glow, star]);
  return <Animated.View style={[styles.star, { left: star.x * width, top: star.y * horizonY, width: star.size, height: star.size, borderRadius: star.size, opacity: glow }]} />;
}

/** Every 8–20 s a streak flashes across the upper sky. */
function ShootingStar({ width, horizonY }: { width: number; horizonY: number }) {
  const run = useRef(new Animated.Value(0)).current;
  const [path, setPath] = useState({ x: 0, y: 0 });
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const next = () => {
      timer = setTimeout(() => {
        setPath({ x: width * (0.35 + Math.random() * 0.6), y: horizonY * Math.random() * 0.35 });
        run.setValue(0);
        Animated.timing(run, { toValue: 1, duration: 750, easing: Easing.out(Easing.quad), useNativeDriver: true }).start(next);
      }, 8000 + Math.random() * 12000);
    };
    next();
    return () => { clearTimeout(timer); run.stopAnimation(); };
  }, [width, horizonY, run]);
  return (
    <Animated.View style={[styles.shooting, { left: path.x, top: path.y, opacity: run.interpolate({ inputRange: [0, 0.15, 0.7, 1], outputRange: [0, 1, 0.8, 0] }),
      transform: [{ translateX: run.interpolate({ inputRange: [0, 1], outputRange: [0, -90] }) }, { translateY: run.interpolate({ inputRange: [0, 1], outputRange: [0, 34] }) }, { rotate: "-20deg" }] }]}>
      <LinearGradient colors={["#ffffff", "rgba(255,255,255,0)"]} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={StyleSheet.absoluteFill} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  veil: { position: "absolute", top: 0, left: 0, right: 0 },
  cloud: { position: "absolute", left: 0 },
  // Soft edges: each puff's own glow in its color blurs its outline.
  puff: { position: "absolute", overflow: "visible", shadowOpacity: 0.85, shadowRadius: 7, shadowOffset: { width: 0, height: 0 } },
  star: { position: "absolute", backgroundColor: "#ffffff", shadowColor: "#ffffff", shadowOpacity: 0.9, shadowRadius: 2, shadowOffset: { width: 0, height: 0 } },
  shooting: { position: "absolute", width: 60, height: 1.5, overflow: "hidden" },
});
