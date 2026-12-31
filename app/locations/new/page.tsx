import { redirect } from "next/navigation";

/** Location creation now lives in the /locations workspace (create modal). */
export default function NewLocationPage() {
  redirect("/locations");
}
