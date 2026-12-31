import { redirect } from "next/navigation";

/** Location editing now lives in the /locations workspace (edit modal). */
export default function EditLocationPage() {
  redirect("/locations");
}
