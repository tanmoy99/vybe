import { redirect } from "next/navigation";

/** Universe was the old home screen; Home replaced it. Kept so old links still work. */
export default function UniversePage() {
  redirect("/home");
}
