import { DEMO_ESTABLISHMENTS } from "@/lib/demo-data";
import Lieu from "./Lieu";

export function generateStaticParams() {
  return DEMO_ESTABLISHMENTS.map((e) => ({ id: e.id }));
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <Lieu id={id} />;
}
