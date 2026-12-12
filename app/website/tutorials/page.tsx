import { redirect } from "next/navigation";

export const metadata = { title: "Tutorials | Balata" };
export const viewport = { width: "device-width", initialScale: 1, maximumScale: 5, userScalable: true };

export default function Page() {
  redirect("/website/help");
}
