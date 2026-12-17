import { Box, Palette, Route } from "lucide-react";
import c from "./coursePage.module.css";

const COPY = {
  style: { icon: Palette, title: "Balata style", text: "The course drawn in Balata's own look instead of photos." },
  "3d": { icon: Box, title: "3D", text: "Spin around the hole with real hills and trees." },
  shots: { icon: Route, title: "Shots", text: "Every shot traced on the hole, from tee to cup." },
} as const;

/** A layer that isn't built yet. Everything mapped today is saved in the form these will need. */
export function ComingSoonTab({ tab }: { tab: keyof typeof COPY }) {
  const { icon: Icon, title, text } = COPY[tab];
  return <div className={c.comingSoon}>
    <Icon size={28} strokeWidth={1.3} />
    <strong>{title}</strong>
    <p>{text}</p>
    <small>Coming soon. What you map now is what this will use.</small>
  </div>;
}
