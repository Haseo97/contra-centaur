import { ContraApp } from "@/components/ContraApp";
import { fetchContraData } from "@/lib/centaur";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const initialData = await fetchContraData();
  return <ContraApp initialData={initialData} />;
}
