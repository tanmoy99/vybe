import { redirect } from "next/navigation";

/** Discover opens on Plans; the tabs at the top switch to People and Communities. */
export default function DiscoverPage() {
  redirect("/plans");
}
