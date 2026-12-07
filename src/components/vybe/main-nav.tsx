import { connection } from "next/server";
import { getSessionUser } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import { MobileTabBar, SideNav } from "./app-nav";

/** Badge for Chats: incoming connection requests plus unread messages. Reads the session; render in <Suspense>. */
async function chatsBadge() {
  await connection(); // the auth client checks token expiry against the clock
  const user = await getSessionUser();
  if (!user) return 0;
  const supabase = await createClient();
  const { data } = await supabase.rpc("my_connections");
  return (data ?? []).reduce((n, row) => n + (row.kind === "incoming" ? 1 : row.unread ?? 0), 0);
}

export async function MainMobileNav() {
  return <MobileTabBar badges={{ "/connections": await chatsBadge() }} />;
}

export async function MainSideNav({ footer }: { footer?: React.ReactNode }) {
  return <SideNav badges={{ "/connections": await chatsBadge() }} footer={footer} />;
}
