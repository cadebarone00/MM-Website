import { useEffect, useRef, useState } from "react";
import { Animated, Easing, StyleSheet, View } from "react-native";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { mixColor, type SkyLook } from "~/lib/sky.ts";
import { DEFAULT_SCENE, type WeatherScene } from "~/lib/weatherScene.ts";
import { LiveClouds, LiveStars } from "~/components/play/LiveSkyParts.tsx";
import { FarFog, Lightning, NearFog, Rain, Snow } from "~/components/play/WeatherEffects.tsx";

const GROUND = require("../../../assets/images/fairway-ground.webp");
const PALMS = require("../../../assets/images/fairway-palms.webp");
const MOUNTAINS = require("../../../assets/images/fairway-mountains.webp");
/** The photo's size, its horizon and where the palm tops were cut off (scripts/make-play-sky-layers.py). */
const PHOTO_W = 1200;
const PHOTO_H = 928;
const HORIZON = 370 / PHOTO_H;
const PALM_CUT = 298 / PHOTO_H;
/** Storm grey the sky / clouds / light lean toward as the weather gets gloomy (day → night). */
const GLOOM_DAY = "#6b737c";
const GLOOM_NIGHT = "#14181f";

/**
 * The live sky behind the Play box (project_specs.md "Living sky + sun shadows" and "Live sky + real weather", owner
 * 2026-12-08). Layers, back → front: sky colors for the time of day (greyed by gloomy weather), the low glow on the sun's
 * side, twinkling stars (+ shooting stars), moon, the sun peeking in, drifting clouds (new every time), the mountains,
 * far fog, the palm tops (swaying in the wind), the ground (fairway, clubhouse) — each with the time-of-day light and the
 * weather's gloom — then near fog, rain or snow, and lightning. The photo's own sky is never shown. Every image layer lines
 * up with the photo (same size, cover, top).
 */
export function LivingSky({ look, height, scene = DEFAULT_SCENE, paused = false, still = false }: {
  look: SkyLook; height: number;
  /** The weather to show (weatherScene.ts); default = a pleasant few-clouds sky. */
  scene?: WeatherScene;
  /** Tab not showing: motion stops where it is. */
  paused?: boolean;
  /** Reduce Motion: nothing moves (rain / snow stand still, no lightning, no sway). */
  still?: boolean;
}) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const width = size.width;
  // The sky fills the whole box, up to the top of the phone (owner 2026-12-08); the photo (mountains, palms, fairway)
  // stays pinned in the bottom `height` points exactly where it was. Everything above it is drawn sky.
  const above = Math.max(0, size.height - height);
  // The photo covers the box: it's scaled to whichever side needs it and centered sideways.
  const scale = width ? Math.max(width / PHOTO_W, height / PHOTO_H) : height / PHOTO_H;
  const shownW = PHOTO_W * scale;
  const shownH = PHOTO_H * scale;
  /** The horizon measured from the top of the whole sky (it sits `above` + the photo's own horizon). */
  const horizonY = above + shownH * HORIZON;
  const toBoxX = (x: number) => x * shownW - (shownW - (width || shownW)) / 2;
  const cover = { contentFit: "cover" as const, contentPosition: "top" as const };
  const moving = !paused && !still;

  // Gloomy weather greys everything and hides the sun, glow, moon and stars.
  const gloomGrey = mixColor(GLOOM_DAY, GLOOM_NIGHT, look.night);
  const g = scene.gloom;
  const gradient = skyColors(look, scene);
  const { lit: cloudLit, shade: cloudShade } = cloudColors(look, scene);
  const clearSky = 1 - Math.min(1, scene.clouds * 1.1);
  const glowStrength = look.glow.strength * (1 - g * 0.85);
  const fogColor = mixColor("#dfe5ea", "#3a4252", look.night);

  // Palms bend from the roofline: lean with the wind and rock in it. The skew is balanced so the roofline stays put.
  const sway = useSway(scene.sway, scene.wind, moving);
  const cutY = shownH * PALM_CUT - height / 2;
  const lightLayers = (source: number) => <>
    <Image source={source} {...cover} style={StyleSheet.absoluteFill} accessible={false} />
    {look.ground.opacity > 0.01 && <Image source={source} {...cover} tintColor={look.ground.color} style={[StyleSheet.absoluteFill, { opacity: look.ground.opacity }]} accessible={false} />}
    {g > 0.02 && <Image source={source} {...cover} tintColor={gloomGrey} style={[StyleSheet.absoluteFill, { opacity: g * 0.32 }]} accessible={false} />}
  </>;

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill} onLayout={e => setSize({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}>
      <LinearGradient colors={gradient} locations={[0, 0.6, 1]} style={[styles.skyBand, { height: horizonY + 4 }]} />
      {glowStrength > 0.01 && <>
        {/* Low glow on the sun's side, strongest at the horizon. */}
        {/* Rises from the bottom of the sun's side and fades out before the top edge, so the top of the sky is one clean
            color that matches the sky shown above the box when the page is pulled down. */}
        <LinearGradient colors={[withAlpha(look.glow.color, 0.85 * glowStrength), withAlpha(look.glow.color, 0)]}
          start={{ x: look.glow.side === "left" ? 0 : 1, y: 1 }} end={{ x: look.glow.side === "left" ? 0.55 : 0.45, y: 0.25 }}
          style={[styles.skyBand, { height: horizonY + 4 }]} />
        <LinearGradient colors={[withAlpha(look.glow.color, 0), withAlpha(look.glow.color, 0.55 * glowStrength)]} locations={[0.35, 1]}
          style={[styles.skyBand, { height: horizonY + 4 }]} />
      </>}
      <LiveStars amount={look.stars * clearSky} width={width} horizonY={horizonY} paused={paused} still={still} />
      {look.moon * clearSky > 0.01 && <View style={[styles.moon, { left: (width || shownW) * 0.78, top: horizonY * 0.32, opacity: look.moon * clearSky }]} />}
      {look.sun && clearSky > 0.05 && <View style={[styles.sun, { left: toBoxX(look.sun.x) - 16, top: look.sun.y * horizonY - 16, backgroundColor: look.sun.color, shadowColor: look.sun.color, opacity: look.sun.opacity * clearSky }]} />}
      <LiveClouds amount={scene.clouds} wind={scene.wind} depth={scene.depth} mph={scene.mph} lit={cloudLit} shade={cloudShade} opacity={look.clouds.opacity} width={width} horizonY={horizonY} paused={paused} still={still} />
      <View style={[styles.photo, { top: above, height }]}>
        <Image source={MOUNTAINS} {...cover} style={StyleSheet.absoluteFill} accessible={false} />
        {look.mountains.opacity > 0.01 && <Image source={MOUNTAINS} {...cover} tintColor={look.mountains.color} style={[StyleSheet.absoluteFill, { opacity: look.mountains.opacity }]} accessible={false} />}
        {g > 0.02 && <Image source={MOUNTAINS} {...cover} tintColor={gloomGrey} style={[StyleSheet.absoluteFill, { opacity: g * 0.4 }]} accessible={false} />}
      </View>
      <FarFog amount={scene.fog} color={fogColor} horizonY={horizonY} />
      <View style={[styles.photo, { top: above, height }]}>
      <Animated.View style={[StyleSheet.absoluteFill, { transform: [
        // skewX tips tops LEFT for a positive angle (y grows downward), so sway +1 (wind blowing right) = a negative angle.
        { translateX: sway.interpolate({ inputRange: [-1, 1], outputRange: [-Math.tan(rad(MAX_SWAY)) * cutY, Math.tan(rad(MAX_SWAY)) * cutY] }) },
        { skewX: sway.interpolate({ inputRange: [-1, 1], outputRange: [`${MAX_SWAY}deg`, `${-MAX_SWAY}deg`] }) },
      ] }]}>
        {lightLayers(PALMS)}
      </Animated.View>
      {lightLayers(GROUND)}
      <NearFog amount={scene.fog} color={fogColor} height={height} />
      </View>
      {/* Rain, snow and lightning fill the whole sky, up to the top of the phone. */}
      <Rain amount={scene.rain} wind={scene.wind} width={width} height={size.height || height} moving={moving} />
      <Snow amount={scene.snow} wind={scene.wind} width={width} height={size.height || height} moving={moving} />
      <Lightning on={scene.lightning && moving} height={size.height || height} />
    </View>
  );
}

/**
 * The sky's colors top → horizon for the time of day, greyed by gloomy weather. The top color also fills the space above
 * the Play box when the page is pulled down, so it's still sky up there (owner 2026-12-08).
 */
export function skyColors(look: SkyLook, scene: WeatherScene = DEFAULT_SCENE): [string, string, string] {
  const gloomGrey = mixColor(GLOOM_DAY, GLOOM_NIGHT, look.night);
  return look.gradient.map(color => mixColor(color, gloomGrey, scene.gloom * 0.75)) as [string, string, string];
}

/** Cloud colors for the time of day, greyed by gloomy weather. */
export function cloudColors(look: SkyLook, scene: WeatherScene = DEFAULT_SCENE): { lit: string; shade: string } {
  const gloomGrey = mixColor(GLOOM_DAY, GLOOM_NIGHT, look.night);
  return {
    lit: mixColor(look.clouds.lit, gloomGrey, scene.gloom * 0.7),
    shade: mixColor(look.clouds.shade, mixColor(gloomGrey, "#000000", 0.35), scene.gloom * 0.8),
  };
}

/**
 * The exact color at the very top of the sky: the top sky color, plus the grey overcast veil when it's cloudy (LiveClouds).
 * Fills the space above the Play box when the page is pulled down, so it blends right in (owner 2026-12-08).
 */
export function skyTopColor(look: SkyLook, scene: WeatherScene = DEFAULT_SCENE): string {
  const top = skyColors(look, scene)[0];
  const veil = scene.clouds > 0.6 ? Math.min(1, (scene.clouds - 0.6) * 1.6 * look.clouds.opacity) : 0;
  return veil > 0 ? mixColor(top, cloudColors(look, scene).shade, veil) : top;
}

/** The most the palms ever bend, in degrees. */
const MAX_SWAY = 4.5;
const rad = (d: number) => (d * Math.PI) / 180;

/**
 * Palm sway as -1..1 of MAX_SWAY: a lean with the wind plus a rocking gust, both growing with `amount` (0 calm .. 1 hard).
 * Holds at the lean when not moving.
 */
function useSway(amount: number, wind: number, moving: boolean) {
  const lean = Math.max(-0.6, Math.min(0.6, Math.sign(wind || 1) * amount * 0.45));
  const rock = amount * 0.4;
  const value = useRef(new Animated.Value(lean)).current;
  useEffect(() => {
    value.setValue(lean);
    if (!moving || amount <= 0.01) return;
    const period = 2600 - amount * 1100;
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(value, { toValue: lean + rock, duration: period / 2, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      Animated.timing(value, { toValue: lean - rock * 0.6, duration: period / 2, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [amount, lean, rock, moving, value]);
  return value;
}

/** #rrggbb + alpha (0..1) → #rrggbbaa. */
function withAlpha(hex: string, alpha: number) {
  return `${hex}${Math.round(Math.min(1, Math.max(0, alpha)) * 255).toString(16).padStart(2, "0")}`;
}

const styles = StyleSheet.create({
  skyBand: { position: "absolute", top: 0, left: 0, right: 0 },
  /** The photo layers: the bottom `height` points of the box. */
  photo: { position: "absolute", left: 0, right: 0 },
  moon: { position: "absolute", width: 18, height: 18, borderRadius: 9, backgroundColor: "#f4f1e4",
    shadowColor: "#f4f1e4", shadowOpacity: 0.8, shadowRadius: 10, shadowOffset: { width: 0, height: 0 } },
  sun: { position: "absolute", width: 32, height: 32, borderRadius: 16, shadowOpacity: 0.95, shadowRadius: 22, shadowOffset: { width: 0, height: 0 } },
});
