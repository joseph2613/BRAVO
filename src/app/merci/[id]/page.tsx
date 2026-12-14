import { DEMO_EMPLOYEES } from "@/lib/demo-data";
import Merci from "./Merci";

// Page ouverte quand un client scanne le QR code d'un employé.
export function generateStaticParams() {
  return DEMO_EMPLOYEES.map((e) => ({ id: e.id }));
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <Merci id={id} />;
}
