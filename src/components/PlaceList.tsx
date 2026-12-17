"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { ArrowUpRight } from "lucide-react";
import type { SearchResults } from "@/lib/api";

export function PlaceList({ places }: { places: SearchResults["places"] }) {
  return (
    <ul className="mt-2 grid gap-2.5">
      {places.map((p, i) => (
        <motion.li
          key={p.id}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18, ease: "easeOut", delay: Math.min(i, 6) * 0.03 }}
        >
          <Link href={`/etablissement/${p.id}`} className="flex items-center gap-3 rounded-2xl bg-paper p-3 shadow-card transition active:scale-[0.99]">
            <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-ink font-display text-[17px] font-extrabold text-tomato">
              {p.name.replace(/^(le|la|les|l')\s*/i, "").charAt(0).toUpperCase()}
            </span>
            <span className="min-w-0 flex-1 leading-tight">
              <span className="block truncate font-display text-[15.5px] font-extrabold">{p.name}</span>
              <span className="block truncate text-[13px] text-muted">
                {[p.kind, p.city].filter(Boolean).join(" · ")}
                {p.team > 0 && ` · ${p.team} dans l'équipe`}
              </span>
            </span>
            <ArrowUpRight className="size-5 shrink-0" />
          </Link>
        </motion.li>
      ))}
    </ul>
  );
}
