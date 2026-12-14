import { DEMO_EMPLOYEES } from "@/lib/demo-data";
import Profil from "./Profil";

export function generateStaticParams() {
  return DEMO_EMPLOYEES.map((e) => ({ id: e.id }));
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <Profil id={id} />;
}
