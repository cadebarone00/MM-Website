import { useEffect, useMemo, useRef } from "react";
import { Animated, Easing, StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { colors } from "~/lib/theme.ts";

/**
 * Weather drawn over the Play box's live sky (project_specs.md "Live sky + real weather on the Play box", part C, owner
 * 2026-12-08): rain streaks slanted by the wind, drifting snow, lightning flashes, and fog. `paused` (tab not showing) stops
 * motion; `still` (Reduce Motion) shows rain / snow standing still and never flashes.
 */

/** Runs 0 → 1 forever from a random starting point, `duration` ms per lap, while `running`. */
function useLap(duration: number, running: boolean, start: number) {
  const value = useRef(new Animated.Value(start)).current;
  const at = useRef(start);
  useEffect(() => {
    if (!running) return;
    let loop: Animated.CompositeAnimation | null = null;
    const first = Animated.timing(value, { toValue: 1, duration: duration * (1 - at.current), easing: Easing.linear, useNativeDriver: true });
    first.start(({ finished }) => {
      if (!finished) return;
      value.setValue(0);
      loop = Animated.loop(Animated.timing(value, { toValue: 1, duration, easing: Easing.linear, useNativeDriver: true }));
      loop.start();
    });
    return () => { first.stop(); loop?.stop(); value.stopAnimation(v => { at.current = v; }); };
  }, [running, duration, value]);
  return value;
}

type Drop = { x: number; len: number; alpha: number; speed: number; start: number };

/** Rain: thin streaks falling across the whole box, more and faster the harder it rains, leaning with the wind. */
export function Rain({ amount, wind, width, height, moving }: { amount: number; wind: number; width: number; height: number; moving: boolean }) {
  const drops = useMemo<Drop[]>(() => Array.from({ length: Math.round(30 + amount * 90) }, () => ({
    x: Math.random() * 1.3 - 0.15, len: 10 + Math.random() * 12, alpha: 0.18 + Math.random() * 0.3, speed: 520 + Math.random() * 380, start: Math.random(),
  })), [Math.round(amount * 10)]);
  if (amount <= 0.01 || !width) return null;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { height }]}>
      {drops.map((d, i) => <RainDrop key={i} drop={d} wind={wind} width={width} height={height} moving={moving} />)}
    </View>
  );
}

function RainDrop({ drop, wind, width, height, moving }: { drop: Drop; wind: number; width: number; height: number; moving: boolean }) {
  const fall = height + drop.len;
  const lap = useLap((fall / drop.speed) * 1000, moving, drop.start);
  const drift = wind * height * 0.35;
  return (
    <Animated.View style={[styles.drop, { left: drop.x * width, height: drop.len, opacity: drop.alpha, transform: [
      { translateX: lap.interpolate({ inputRange: [0, 1], outputRange: [0, drift] }) },
      { translateY: lap.interpolate({ inputRange: [0, 1], outputRange: [-drop.len, height] }) },
      { rotate: `${-wind * 18}deg` },
    ] }]} />
  );
}

type Flake = { x: number; size: number; speed: number; sway: number; start: number; alpha: number };

/** Snow: soft flakes drifting down, wobbling side to side and carried by the wind. */
export function Snow({ amount, wind, width, height, moving }: { amount: number; wind: number; width: number; height: number; moving: boolean }) {
  const flakes = useMemo<Flake[]>(() => Array.from({ length: Math.round(25 + amount * 55) }, () => ({
    x: Math.random() * 1.2 - 0.1, size: 2 + Math.random() * 2.5, speed: 22 + Math.random() * 30, sway: 6 + Math.random() * 10, start: Math.random(), alpha: 0.55 + Math.random() * 0.4,
  })), [Math.round(amount * 10)]);
  if (amount <= 0.01 || !width) return null;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { height }]}>
      {flakes.map((f, i) => <SnowFlake key={i} flake={f} wind={wind} width={width} height={height} moving={moving} />)}
    </View>
  );
}

function SnowFlake({ flake, wind, width, height, moving }: { flake: Flake; wind: number; width: number; height: number; moving: boolean }) {
  const lap = useLap(((height + 10) / flake.speed) * 1000, moving, flake.start);
  const drift = wind * 60;
  return (
    <Animated.View style={[styles.flake, { left: flake.x * width, width: flake.size, height: flake.size, borderRadius: flake.size, opacity: flake.alpha, transform: [
      { translateX: lap.interpolate({ inputRange: [0, 0.25, 0.5, 0.75, 1], outputRange: [0, flake.sway + drift * 0.25, drift * 0.5, -flake.sway + drift * 0.75, drift] }) },
      { translateY: lap.interpolate({ inputRange: [0, 1], outputRange: [-10, height] }) },
    ] }]} />
  );
}

/** Lightning: every 4–11 s the whole scene flickers white (a double flash). Never with Reduce Motion. */
export function Lightning({ on, height }: { on: boolean; height: number }) {
  const flash = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!on) return;
    let timer: ReturnType<typeof setTimeout>;
    const next = () => {
      timer = setTimeout(() => {
        Animated.sequence([
          Animated.timing(flash, { toValue: 0.7, duration: 60, useNativeDriver: true }),
          Animated.timing(flash, { toValue: 0.1, duration: 90, useNativeDriver: true }),
          Animated.timing(flash, { toValue: 0.55, duration: 60, useNativeDriver: true }),
          Animated.timing(flash, { toValue: 0, duration: 380, useNativeDriver: true }),
        ]).start(next);
      }, 4000 + Math.random() * 7000);
    };
    next();
    return () => { clearTimeout(timer); flash.stopAnimation(); flash.setValue(0); };
  }, [on, flash]);
  return <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { height, backgroundColor: "#eef3ff", opacity: flash }]} />;
}

/** Fog far away: a veil rising from the horizon that swallows the mountains first. Drawn over the mountains. */
export function FarFog({ amount, color, horizonY }: { amount: number; color: string; horizonY: number }) {
  if (amount <= 0.01) return null;
  return <LinearGradient pointerEvents="none" colors={[`${color}00`, alpha(color, Math.min(1, amount * 1.15))]} locations={[0.15, 1]} style={[styles.band, { height: horizonY + 8 }]} />;
}

/** Fog close by: a lighter haze over the whole course. Drawn over the ground. */
export function NearFog({ amount, color, height }: { amount: number; color: string; height: number }) {
  if (amount <= 0.01) return null;
  return <LinearGradient pointerEvents="none" colors={[alpha(color, amount * 0.55), alpha(color, amount * 0.2)]} style={[StyleSheet.absoluteFill, { height }]} />;
}

function alpha(hex: string, a: number) {
  return `${hex}${Math.round(Math.min(1, Math.max(0, a)) * 255).toString(16).padStart(2, "0")}`;
}

const styles = StyleSheet.create({
  drop: { position: "absolute", top: 0, width: 1.2, borderRadius: 1, backgroundColor: "#dfe9f3" },
  flake: { position: "absolute", top: 0, backgroundColor: colors.white },
  band: { position: "absolute", top: 0, left: 0, right: 0 },
});
