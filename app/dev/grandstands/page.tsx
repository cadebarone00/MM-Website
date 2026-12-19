import type { Metadata } from "next";
import { GrandstandLab } from "@/components/courseKit/GrandstandLab";

export const metadata: Metadata = { title: "Grandstands, Course Kit", robots: { index: false, follow: false } };

export default function Page() { return <GrandstandLab />; }
