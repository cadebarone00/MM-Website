import { redirect } from "next/navigation";

/** Games is now the Compete section on the home page (owner 2026-12-12); old links land there. */
export default function Page() {
  redirect("/website#compete");
}
