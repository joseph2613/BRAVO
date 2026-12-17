"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { PlaceList } from "@/components/PlaceList";
import { Clock, MapPin, Search, Store, UserRound, X } from "lucide-react";
import { AppFrame, Avatar, Spinner, cx } from "@/components/ui";
import { search, type SearchResults } from "@/lib/api";
import { useSession } from "@/lib/session";

type Filter = "tout" | "lieux" | "personnes" | "publications";
const FILTERS: { key: Filter; label: string }[] = [
  { key: "tout", label: "Tout" },
  { key: "lieux", label: "Lieux" },
  { key: "personnes", label: "Personnes" },
  { key: "publications", label: "Publications" },
];
const CATEGORIES = [
  "Restaurant",
  "Bistrot",
  "Bar",
  "Café",
  "Boulangerie",
  "Boutique",
];
const RECENT_KEY = "hapicy-recent-search";

function readRecent(): string[] {
  try {
    return JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]");
  } catch {
    return [];
  }
}

export default function Recherche() {
  const { user } = useSession();
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Filter>("tout");
  const [res, setRes] = useState<SearchResults | null>(null);
  const [all, setAll] = useState<SearchResults | null>(null);
  const [recent, setRecent] = useState<string[]>([]);
  const input = useRef<HTMLInputElement>(null);

  // ?q=… dans l'adresse (lien depuis une ville, une catégorie…)
  useEffect(() => {
    const initial = new URLSearchParams(location.search).get("q") ?? "";
    // eslint-disable-next-line react-hooks/set-state-in-effect -- lecture de l'adresse et du stockage au montage
    setQ(initial);
    setRecent(readRecent());
    search("", null).then(setAll);
    if (!initial) input.current?.focus();
  }, []);

  useEffect(() => {
    const term = q.trim();
    if (!term) return;
    const t = setTimeout(() => {
      search(term, user?.id ?? null).then(setRes);
      history.replaceState(
        null,
        "",
        `/recherche?q=${encodeURIComponent(term)}`,
      );
    }, 180);
    return () => clearTimeout(t);
  }, [q, user?.id]);

  function remember(term: string) {
    const t = term.trim();
    if (!t) return;
    const next = [
      t,
      ...readRecent().filter((x) => x.toLowerCase() !== t.toLowerCase()),
    ].slice(0, 6);
    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
    setRecent(next);
  }

  const cities = useMemo(() => {
    const m = new Map<string, number>();
    for (const p of all?.places ?? [])
      if (p.city) m.set(p.city, (m.get(p.city) ?? 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [all]);

  const term = q.trim();
  const show = (f: Filter) => filter === "tout" || filter === f;
  const count = res
    ? res.places.length + res.people.length + res.posts.length
    : 0;

  return (
    <AppFrame title="Rechercher">
      {/* ---------- Champ de recherche ---------- */}
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          remember(q);
          input.current?.blur();
        }}
        className="sticky top-[60px] z-20 -mx-4 bg-cream/95 px-4 pb-3 pt-1 backdrop-blur-md"
      >
        <label className="flex h-14 items-center gap-2.5 rounded-2xl bg-paper px-4 shadow-card focus-within:shadow-[0_0_0_1.5px_#111,3px_3px_0_0_#ffd43b]">
          <Search className="size-5 shrink-0" strokeWidth={2.4} />
          <input
            ref={input}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onBlur={() => remember(q)}
            type="search"
            enterKeyHint="search"
            placeholder="Un resto, un café, une boutique, un prénom…"
            aria-label="Rechercher"
            className="h-full min-w-0 flex-1 bg-transparent text-[16px] outline-none placeholder:text-muted [&::-webkit-search-cancel-button]:hidden"
          />
          {q && (
            <button
              type="button"
              onClick={() => setQ("")}
              aria-label="Effacer"
              className="grid size-8 place-items-center rounded-full bg-cream"
            >
              <X className="size-4" />
            </button>
          )}
        </label>
        {term && (
          <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto">
            {FILTERS.map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => setFilter(f.key)}
                aria-pressed={filter === f.key}
                className={cx(
                  "shrink-0 rounded-full px-4 py-2 font-display text-[13px] font-bold ring-[1.5px] ring-ink transition active:scale-95",
                  filter === f.key ? "bg-ink text-white" : "bg-paper",
                )}
              >
                {f.label}
              </button>
            ))}
          </div>
        )}
      </form>

      {!term ? (
        /* ---------- Avant de taper : idées de recherche ---------- */
        <div className="grid gap-6 pb-4">
          {recent.length > 0 && (
            <section>
              <div className="flex items-center justify-between">
                <h2 className="font-display text-[17px] font-extrabold">
                  Récemment
                </h2>
                <button
                  onClick={() => {
                    localStorage.removeItem(RECENT_KEY);
                    setRecent([]);
                  }}
                  className="text-[13px] font-semibold text-muted underline underline-offset-2"
                >
                  Effacer
                </button>
              </div>
              <ul className="mt-2 grid">
                {recent.map((r) => (
                  <li key={r}>
                    <button
                      onClick={() => setQ(r)}
                      className="flex min-h-11 w-full items-center gap-3 text-left text-[15px]"
                    >
                      <Clock className="size-4 text-muted" /> {r}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {cities.length > 0 && (
            <section>
              <h2 className="font-display text-[17px] font-extrabold">
                Par ville
              </h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {cities.map(([c, n], i) => (
                  <button
                    key={c}
                    onClick={() => setQ(c)}
                    className={cx(
                      "inline-flex items-center gap-1.5 rounded-xl bg-paper px-3.5 py-2.5 font-display text-[14px] font-bold shadow-card transition active:scale-95",
                      i % 2 ? "rotate-1" : "-rotate-1",
                    )}
                  >
                    <MapPin className="size-4" /> {c}
                    <span className="rounded-md bg-tomato px-1.5 text-[11px] tabular-nums text-black">
                      {n}
                    </span>
                  </button>
                ))}
              </div>
            </section>
          )}

          <section>
            <h2 className="font-display text-[17px] font-extrabold">
              Par type de lieu
            </h2>
            <div className="mt-3 grid grid-cols-3 gap-2">
              {CATEGORIES.map((c) => (
                <button
                  key={c}
                  onClick={() => setQ(c)}
                  className="grid min-h-16 place-items-center rounded-2xl bg-paper px-2 text-center font-display text-[13.5px] font-bold ring-[1.5px] ring-ink transition active:scale-95"
                >
                  {c}
                </button>
              ))}
            </div>
          </section>

          <section>
            <h2 className="font-display text-[17px] font-extrabold">
              Tous les lieux
            </h2>
            {!all ? (
              <Spinner />
            ) : all.places.length === 0 ? (
              <p className="mt-2 rounded-2xl border border-dashed border-sand p-5 text-center text-pretty text-muted">
                Aucun lieu pour l&apos;instant. Les établissements apparaîtront
                ici dès leur inscription.
              </p>
            ) : (
              <PlaceList places={all.places} />
            )}
          </section>
        </div>
      ) : !res ? (
        <Spinner />
      ) : count === 0 ? (
        <div className="px-6 py-14 text-center">
          <Search className="mx-auto size-10 text-muted" />
          <h2 className="mt-3 text-balance font-display text-xl font-extrabold">
            Aucun résultat pour « {term} »
          </h2>
          <p className="mt-1 text-pretty text-muted">
            Essayez une ville, un type de lieu ou un prénom.
          </p>
          <button
            onClick={() => setQ("")}
            className="mt-5 rounded-2xl bg-ink px-5 py-3 font-display font-bold text-white shadow-[3px_3px_0_0_#ffd43b]"
          >
            Voir toutes les idées
          </button>
        </div>
      ) : (
        <div className="grid gap-6 pb-4">
          {show("lieux") && res.places.length > 0 && (
            <section>
              <SectionTitle icon={Store} n={res.places.length}>
                Lieux
              </SectionTitle>
              <PlaceList places={res.places} />
            </section>
          )}
          {show("personnes") && res.people.length > 0 && (
            <section>
              <SectionTitle icon={UserRound} n={res.people.length}>
                Personnes
              </SectionTitle>
              <ul className="mt-2 grid gap-2">
                {res.people.map((p) => (
                  <li
                    key={p.id}
                    className="flex items-center gap-3 rounded-2xl bg-paper p-3 ring-1 ring-sand"
                  >
                    <Link
                      href={`/profil/${p.id}`}
                      className="flex min-w-0 flex-1 items-center gap-3"
                    >
                      <Avatar
                        name={`${p.first_name} ${p.last_name ?? ""}`}
                        src={p.photo_url}
                        size={44}
                      />
                      <span className="min-w-0 leading-tight">
                        <span className="block truncate font-display text-[15px] font-bold">
                          {p.first_name} {p.last_name}
                        </span>
                        <span className="block truncate text-[13px] text-muted">
                          {p.job_title} · {p.establishment_name}
                        </span>
                      </span>
                    </Link>
                    <Link
                      href={`/merci/${p.id}`}
                      className="shrink-0 rounded-xl bg-ink px-3 py-2 font-display text-[13px] font-bold text-white"
                    >
                      Merci
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {show("publications") && res.posts.length > 0 && (
            <section>
              <SectionTitle icon={Search} n={res.posts.length}>
                Publications
              </SectionTitle>
              <ul className="mt-2 grid gap-2">
                {res.posts.map((p) => (
                  <li key={p.id}>
                    <Link
                      href={`/communaute#post-${p.id}`}
                      className="block rounded-2xl bg-paper p-3.5 ring-1 ring-sand"
                    >
                      <p className="font-display text-[14px] font-bold">
                        {p.establishment?.name ?? p.author.display_name}
                      </p>
                      <p className="mt-0.5 line-clamp-2 text-pretty text-[14px] text-ink/80">
                        {p.body}
                      </p>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}
    </AppFrame>
  );
}

function SectionTitle({
  icon: Icon,
  n,
  children,
}: {
  icon: typeof Search;
  n: number;
  children: React.ReactNode;
}) {
  return (
    <h2 className="flex items-center gap-2 font-display text-[17px] font-extrabold">
      <Icon className="size-4" /> {children}
      <span className="text-[13px] font-semibold text-muted tabular-nums">
        {n}
      </span>
    </h2>
  );
}
