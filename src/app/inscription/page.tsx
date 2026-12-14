"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { AuthCard } from "@/components/AuthCard";
import { Spinner } from "@/components/ui";
import type { Role } from "@/lib/types";

function Inner() {
  const r = useSearchParams().get("role");
  const role: Role = r === "professionnel" || r === "restaurateur" ? r : "membre";
  return <AuthCard key={role} mode="signup" role={role} />;
}

export default function Page() {
  return (
    <Suspense fallback={<Spinner />}>
      <Inner />
    </Suspense>
  );
}
