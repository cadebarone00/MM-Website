import { useEffect, useMemo, useRef } from "react";
import { Animated, StyleSheet, View } from "react-native";
import { Image } from "expo-image";
import { PALM_TREES, type PalmTree } from "~/lib/palmTrees.generated.ts";
import { flutterAt, FROND_SPRING, frondTarget, gustAt, makeGusts, stepSway, treeTraits, windTarget, windinessFromMph, type Sway } from "~/lib/palmWind.ts";

/** How far the upper trunk bends at full push, in degrees (the lower trunk about a third of that). */
const TRUNK_DEG = 7;
const LOWER_TRUNK_SHARE = 0.35;
/** How far the fronds fling on their own, on top of the trunk, at full push. */
const FROND_DEG = 10;
/** How much the crown stretches / squeezes when the fronds thrash (share of its width). */
const FLUTTER_STRETCH = 0.06;
/** Each tree's three parts, top → bottom: crown (fronds), upper trunk, lower trunk (shares of its height). */
const CROWN = 0.28;
const UPPER = 0.27;
const LOWER = 1 - CROWN - UPPER;
/** Gusts are planned this far ahead, then replanned. */
const GUST_WINDOW = 600;

const RAD = Math.PI / 180;

type Tint = { color: string; opacity: number };
type TreeValues = { bend: Animated.Value; crownDeg: Animated.Value; crownShift: Animated.Value; flutter: Animated.Value };

/**
 * The palms, each swaying on its own, with living fronds (owner 2026-12-08: "make a human see it and think wow, wind is
 * blowing those trees for real… the leaves look alive too"). Every tree is its own cut-out (scripts/split-palm-trees.py) and
 * has two springs (palmWind.ts): the heavy trunk — steady lean, gusts rolling across from upwind, its own pockets of air,
 * overshoot and spring-back — and the light fronds on top, which catch each gust a moment sooner, fling further, flick
 * and thrash, and keep stirring after the trunk settles. Each tree is drawn in three parts (lower trunk, upper trunk, crown)
 * that bend more toward the top, so it curves. Runs ~30 times a second while `moving`; holds a still lean otherwise.
 * Placed on the photo: `scale` = photo points → screen points, `cropX` = how much of the photo's left edge is cut off.
 */
export function PalmTrees({ scale, cropX, mph, side, moving, tints }: {
  scale: number; cropX: number; mph: number; side: number; moving: boolean; tints: Tint[];
}) {
  const tallest = useMemo(() => Math.max(...PALM_TREES.map(t => t.h)), []);
  const traits = useMemo(() => PALM_TREES.map((t, i) => treeTraits((t.x + t.w / 2) / 1200, t.h / tallest, i)), [tallest]);
  const values = useRef<TreeValues[]>(PALM_TREES.map(() => ({
    bend: new Animated.Value(0), crownDeg: new Animated.Value(0), crownShift: new Animated.Value(0), flutter: new Animated.Value(1),
  }))).current;
  const windiness = windinessFromMph(mph);

  useEffect(() => {
    const tanLow = Math.tan(TRUNK_DEG * LOWER_TRUNK_SHARE * RAD);
    const tanUp = Math.tan(TRUNK_DEG * RAD);
    // Puts one tree's numbers on screen: the crown rides on top of the bent trunk, then adds its own fling.
    const show = (i: number, bend: number, frond: number, flutter: number) => {
      const h = PALM_TREES[i].h * scale;
      const crownDeg = bend * TRUNK_DEG + frond * FROND_DEG;
      const trunkTop = bend * (tanLow * h * LOWER + tanUp * h * UPPER);
      values[i].bend.setValue(bend);
      values[i].crownDeg.setValue(crownDeg);
      values[i].crownShift.setValue(trunkTop + Math.tan(crownDeg * RAD) * (h * CROWN) / 2);
      values[i].flutter.setValue(1 + flutter * FLUTTER_STRETCH);
    };
    if (!moving) {
      // Still: just the steady lean the wind would give, fronds resting.
      traits.forEach((tree, i) => show(i, windTarget(0, { ...tree, seed: 0.25 }, windiness, side, []), windiness * 0.3 * Math.sign(side || 1), 0));
      return;
    }
    const trunks: Sway[] = traits.map(() => ({ bend: 0, speed: 0 }));
    const fronds: Sway[] = traits.map(() => ({ bend: 0, speed: 0 }));
    let gusts = makeGusts(windiness, GUST_WINDOW, Math.random());
    let t = 0;
    let last = Date.now();
    let frame = 0;
    const dir = side === 0 ? 1 : Math.sign(side);
    const tick = () => {
      const now = Date.now();
      const dt = Math.min(0.05, (now - last) / 1000);
      if (dt >= 1 / 32) {
        last = now;
        t += dt;
        if (t > GUST_WINDOW) { t = 0; gusts = makeGusts(windiness, GUST_WINDOW, Math.random()); }
        traits.forEach((tree, i) => {
          // Small sub-steps keep the springs smooth at ~30 frames a second (the fronds' spring is quick).
          const trunkPush = windTarget(t, tree, windiness, side, gusts);
          const frondPush = frondTarget(t, tree, windiness, side, gusts);
          for (let k = 0; k < 3; k++) {
            trunks[i] = stepSway(trunks[i], trunkPush, dt / 3, tree.freq);
            fronds[i] = stepSway(fronds[i], frondPush, dt / 3, tree.freq * FROND_SPRING.freqTimes, FROND_SPRING.damping);
          }
          show(i, trunks[i].bend, fronds[i].bend, flutterAt(t, tree, windiness, gustAt(t, tree.x, dir, gusts)));
        });
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [moving, windiness, side, traits, values, scale]);

  return (
    <>
      {PALM_TREES.map((tree, i) => <SwayingTree key={i} tree={tree} values={values[i]} scale={scale} cropX={cropX} tints={tints} />)}
    </>
  );
}

function SwayingTree({ tree, values, scale, cropX, tints }: { tree: PalmTree; values: TreeValues; scale: number; cropX: number; tints: Tint[] }) {
  const w = tree.w * scale;
  const h = tree.h * scale;
  const crownH = h * CROWN;
  const upperH = h * UPPER;
  const lowerH = h - crownH - upperH;
  const tanLow = Math.tan(TRUNK_DEG * LOWER_TRUNK_SHARE * RAD);
  const tanUp = Math.tan(TRUNK_DEG * RAD);
  const { bend, crownDeg, crownShift, flutter } = values;
  // bend +1 = leaning right. skewX tips tops LEFT for a positive angle (y grows downward), so the angle is -bend.
  const skewFromBend = (deg: number) => bend.interpolate({ inputRange: [-1, 1], outputRange: [`${deg}deg`, `${-deg}deg`] });
  // Each part bends from its own bottom (shifted so its bottom stays put) and rides on the parts below it.
  const lowerShift = bend.interpolate({ inputRange: [-1, 1], outputRange: [-tanLow * lowerH / 2, tanLow * lowerH / 2] });
  const upperShift = bend.interpolate({ inputRange: [-1, 1], outputRange: [-(tanUp * upperH / 2 + tanLow * lowerH), tanUp * upperH / 2 + tanLow * lowerH] });
  const crownSkew = crownDeg.interpolate({ inputRange: [-90, 90], outputRange: ["90deg", "-90deg"] });
  const layers = (offsetTop: number) => <>
    <Image source={tree.source} contentFit="fill" style={[styles.img, { top: -offsetTop, width: w, height: h }]} accessible={false} />
    {tints.map((tint, k) => tint.opacity > 0.01 && (
      <Image key={k} source={tree.source} contentFit="fill" tintColor={tint.color} style={[styles.img, { top: -offsetTop, width: w, height: h, opacity: tint.opacity }]} accessible={false} />
    ))}
  </>;
  return (
    <View pointerEvents="none" style={[styles.tree, { left: tree.x * scale - cropX, top: tree.y * scale, width: w, height: h }]}>
      <Animated.View style={[styles.part, { top: crownH + upperH, height: lowerH, transform: [{ translateX: lowerShift }, { skewX: skewFromBend(TRUNK_DEG * LOWER_TRUNK_SHARE) }] }]}>
        {layers(crownH + upperH)}
      </Animated.View>
      <Animated.View style={[styles.part, { top: crownH, height: upperH, transform: [{ translateX: upperShift }, { skewX: skewFromBend(TRUNK_DEG) }] }]}>
        {layers(crownH)}
      </Animated.View>
      {/* The fronds: their own fling on top of the trunk, plus a quick stretch / squeeze as they thrash. */}
      <Animated.View style={[styles.part, { top: 0, height: crownH, transform: [{ translateX: crownShift }, { skewX: crownSkew }, { scaleX: flutter }] }]}>
        {layers(0)}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  tree: { position: "absolute", overflow: "visible" },
  part: { position: "absolute", left: 0, right: 0, overflow: "hidden" },
  img: { position: "absolute", left: 0 },
});
