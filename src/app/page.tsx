import { AppShell } from "@/components/AppShell";
import { listVotes } from "@/modules/termin/service";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const { votes, storageMode } = await listVotes();

  return <AppShell initialVotes={votes} initialStorageMode={storageMode} />;
}
