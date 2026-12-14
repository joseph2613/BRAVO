"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Camera } from "lucide-react";
import { AppFrame, Avatar } from "@/components/ui";
import { listFeaturedEmployees } from "@/lib/api";
import type { Employee } from "@/lib/types";

// Le client scanne avec l'appareil photo de son téléphone : aucune appli à installer.
export default function Scanner() {
  const [people, setPeople] = useState<(Employee & { establishment_name: string })[]>([]);
  useEffect(() => {
    listFeaturedEmployees().then(setPeople);
  }, []);
  return (
    <AppFrame title="Scanner">
      <section className="relative overflow-hidden rounded-[30px] bg-night px-6 pb-8 pt-10 text-center text-white">
        <div className="absolute left-1/2 top-10 size-56 -translate-x-1/2 rounded-full bg-tomato/40 blur-[70px]" />
        <div className="relative mx-auto grid size-52 place-items-center">
          {["left-0 top-0 border-l-4 border-t-4 rounded-tl-3xl", "right-0 top-0 border-r-4 border-t-4 rounded-tr-3xl", "left-0 bottom-0 border-l-4 border-b-4 rounded-bl-3xl", "right-0 bottom-0 border-r-4 border-b-4 rounded-br-3xl"].map((c) => (
            <span key={c} className={`absolute size-12 border-coral ${c}`} />
          ))}
          <span className="absolute inset-x-6 top-1/2 h-0.5 bg-coral/80 shadow-[0_0_20px_4px_rgb(255_143_107/0.6)] [animation:floaty_2.4s_ease-in-out_infinite]" />
          <Camera className="size-14 text-white/30" />
        </div>
        <h1 className="relative mt-6 font-display text-[26px] font-extrabold tracking-tight">Ouvrez l&apos;appareil photo</h1>
        <p className="relative mx-auto mt-2 max-w-xs text-[15px] text-white/70">
          Visez le QR code sur le t-shirt ou le badge de la personne qui vous a servi. Aucune application à installer.
        </p>
      </section>
      <h2 className="mt-7 font-display text-[17px] font-extrabold">Essayer avec un exemple</h2>
      <ul className="mt-3 grid gap-2">
        {people.map((p) => (
          <li key={p.id}>
            <Link href={`/merci/${p.id}`} className="flex items-center gap-3 rounded-2xl bg-paper p-3 shadow-card">
              <Avatar name={`${p.first_name} ${p.last_name ?? ""}`} size={44} story />
              <span className="min-w-0 flex-1">
                <span className="block font-display font-bold">{p.first_name}</span>
                <span className="block truncate text-[13px] text-muted">
                  {p.job_title} · {p.establishment_name}
                </span>
              </span>
              <span className="font-display text-sm font-bold text-tomato">Dire merci</span>
            </Link>
          </li>
        ))}
      </ul>
    </AppFrame>
  );
}
