"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { Home, LayoutDashboard, LogIn, Star, UserRound, Users, X } from "lucide-react";
import { initials } from "@/lib/format";
import { useSession } from "@/lib/session";

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

/* ---------- Marque ---------- */
export function Burst({ className = "size-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={cx("text-tomato", className)} aria-hidden>
      <g fill="currentColor">
        {Array.from({ length: 8 }).map((_, i) => (
          <rect key={i} x="10.6" y="1" width="2.8" height="10" rx="1.4" transform={`rotate(${i * 45} 12 12)`} />
        ))}
        <circle cx="12" cy="12" r="3.4" />
      </g>
    </svg>
  );
}

export function Logo({ href = "/", light = false }: { href?: string; light?: boolean }) {
  return (
    <Link href={href} className="inline-flex items-center gap-1.5" aria-label="bravo, accueil">
      <Burst className="size-5" />
      <span className={cx("font-display text-[22px] italic font-semibold tracking-tight", light ? "text-white" : "text-ink")}>
        bravo
      </span>
    </Link>
  );
}

/* ---------- Avatars ---------- */
const TONES = [
  ["#f2c9b8", "#d63f29"],
  ["#dfe6d4", "#4f6b4a"],
  ["#f3dfb5", "#9a6a12"],
  ["#d9dcef", "#3e4a8a"],
  ["#ecd2e3", "#8b3b6c"],
];
export function Avatar({
  name,
  src,
  size = 40,
  ring = false,
}: {
  name: string;
  src?: string | null;
  size?: number;
  ring?: boolean;
}) {
  const tone = TONES[[...name].reduce((s, c) => s + c.charCodeAt(0), 0) % TONES.length];
  return (
    <span
      className={cx(
        "relative inline-grid shrink-0 place-items-center overflow-hidden rounded-full font-display font-semibold",
        ring && "ring-[3px] ring-paper outline-2 outline-tomato",
      )}
      style={{ width: size, height: size, background: tone[0], color: tone[1], fontSize: size * 0.38 }}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" className="size-full object-cover" />
      ) : (
        initials(name)
      )}
    </span>
  );
}

/* ---------- Étoiles ---------- */
export function Stars({ value, size = 14 }: { value: number; size?: number }) {
  return (
    <span className="inline-flex gap-0.5" aria-label={`${value} sur 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          style={{ width: size, height: size }}
          className={i <= Math.round(value) ? "fill-tomato text-tomato" : "fill-sand text-sand"}
        />
      ))}
    </span>
  );
}

/* ---------- Boutons ---------- */
export function Button({
  children,
  variant = "primary",
  className,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "dark" | "ghost" | "soft" }) {
  return (
    <button
      {...rest}
      className={cx(
        "inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-6 text-[15px] font-semibold transition active:scale-[0.98] disabled:opacity-50",
        variant === "primary" && "bg-tomato text-white hover:bg-tomato-dark shadow-[0_8px_20px_-8px_rgb(214_63_41/0.7)]",
        variant === "dark" && "bg-night text-white hover:bg-black",
        variant === "soft" && "bg-blush text-tomato hover:bg-[#f8dacf]",
        variant === "ghost" && "border border-sand bg-paper text-ink hover:bg-white",
        className,
      )}
    >
      {children}
    </button>
  );
}

export function Card({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cx("rounded-[28px] border border-sand/70 bg-paper shadow-card", className)}>{children}</div>;
}

export function Spinner({ label = "Chargement…" }: { label?: string }) {
  return (
    <div className="grid min-h-[40vh] place-items-center text-muted" role="status">
      <div className="flex flex-col items-center gap-3">
        <Burst className="size-8 animate-spin [animation-duration:2.4s]" />
        <span className="text-sm">{label}</span>
      </div>
    </div>
  );
}

/* ---------- Feuille modale (bottom sheet) ---------- */
export function Sheet({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center" role="dialog" aria-modal aria-label={title}>
      <button className="absolute inset-0 bg-ink/40 backdrop-blur-[2px]" onClick={onClose} aria-label="Fermer" />
      <div className="relative max-h-[92dvh] w-full max-w-lg animate-rise overflow-y-auto rounded-t-[32px] bg-paper p-5 pb-8 shadow-float sm:rounded-[32px]">
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-sand sm:hidden" />
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-xl font-semibold">{title}</h2>
          <button onClick={onClose} className="grid size-10 place-items-center rounded-full bg-cream" aria-label="Fermer">
            <X className="size-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

/* ---------- Photos d'exemple (illustrations, en attendant les vraies photos) ---------- */
const ART: Record<string, { bg: string; draw: React.ReactNode }> = {
  plat: {
    bg: "linear-gradient(135deg,#3b2a20,#7a3b22)",
    draw: (
      <>
        <circle cx="200" cy="160" r="110" fill="#f6f1e9" />
        <circle cx="200" cy="160" r="84" fill="#efe4d3" />
        <circle cx="200" cy="160" r="62" fill="#e8913f" />
        <circle cx="185" cy="148" r="20" fill="#f2b56b" opacity=".8" />
        <path d="M168 190c20 10 44 10 64 0" stroke="#5a7a3a" strokeWidth="6" strokeLinecap="round" fill="none" />
        <circle cx="228" cy="142" r="7" fill="#8b2c3b" />
        <circle cx="214" cy="176" r="6" fill="#8b2c3b" />
        <rect x="330" y="70" width="8" height="190" rx="4" fill="#d9cbb5" />
        <rect x="62" y="70" width="8" height="190" rx="4" fill="#d9cbb5" />
      </>
    ),
  },
  vin: {
    bg: "linear-gradient(160deg,#2a1d2b,#5b2333)",
    draw: (
      <>
        <path d="M150 70h60c0 60-10 90-30 95-20-5-30-35-30-95z" fill="#f6f1e9" opacity=".9" />
        <path d="M153 110h54c-3 34-12 50-27 54-15-4-24-20-27-54z" fill="#8b1e2f" />
        <rect x="177" y="165" width="6" height="70" fill="#f6f1e9" opacity=".9" />
        <rect x="150" y="232" width="60" height="7" rx="3" fill="#f6f1e9" opacity=".9" />
        <rect x="250" y="60" width="44" height="180" rx="16" fill="#1a2b22" />
        <rect x="262" y="30" width="20" height="40" rx="6" fill="#1a2b22" />
        <rect x="254" y="130" width="36" height="50" rx="4" fill="#efe4d3" />
      </>
    ),
  },
  salle: {
    bg: "linear-gradient(180deg,#f3c67a,#d9783e)",
    draw: (
      <>
        {[60, 160, 260, 340].map((x, i) => (
          <g key={i}>
            <circle cx={x} cy="50" r="16" fill="#fff6d8" opacity=".9" />
            <rect x={x - 1} y="0" width="2" height="36" fill="#3b2a20" />
          </g>
        ))}
        <rect x="0" y="210" width="400" height="110" fill="#3b2a20" />
        {[90, 210, 320].map((x, i) => (
          <g key={i}>
            <ellipse cx={x} cy="205" rx="52" ry="12" fill="#f6f1e9" />
            <circle cx={x - 30} cy="160" r="14" fill="#2a1d18" />
            <rect x={x - 42} y="172" width="24" height="34" rx="10" fill="#2a1d18" />
            <circle cx={x + 30} cy="160" r="14" fill="#2a1d18" />
            <rect x={x + 18} y="172" width="24" height="34" rx="10" fill="#2a1d18" />
          </g>
        ))}
      </>
    ),
  },
  terrasse: {
    bg: "linear-gradient(180deg,#9fc3c9,#e9d8b8)",
    draw: (
      <>
        <circle cx="320" cy="70" r="30" fill="#fff2c6" />
        <path d="M40 120h320l-30-50H70z" fill="#d63f29" />
        {[70, 130, 190, 250, 310].map((x) => (
          <path key={x} d={`M${x - 30} 120q30 22 60 0`} fill="#b8321f" />
        ))}
        <rect x="196" y="120" width="8" height="130" fill="#3b2a20" />
        <ellipse cx="200" cy="250" rx="70" ry="12" fill="#3b2a20" />
        <rect x="100" y="210" width="40" height="50" rx="8" fill="#4f6b4a" />
        <rect x="260" y="210" width="40" height="50" rx="8" fill="#4f6b4a" />
      </>
    ),
  },
};

export function Photo({ src, alt = "", className }: { src: string; alt?: string; className?: string }) {
  if (src.startsWith("demo:")) {
    const art = ART[src.slice(5)] ?? ART.plat;
    return (
      <div className={cx("overflow-hidden", className)} style={{ background: art.bg }} role="img" aria-label={alt || "Photo d'exemple"}>
        <svg viewBox="0 0 400 300" className="size-full" preserveAspectRatio="xMidYMid slice">
          {art.draw}
        </svg>
      </div>
    );
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} className={cx("object-cover", className)} />;
}

/* ---------- Navigation du bas (comme une app mobile) ---------- */
export function BottomNav() {
  const { user } = useSession();
  const path = usePathname() ?? "";
  const items = [
    { href: "/communaute", label: "Communauté", icon: Users, show: true },
    { href: "/moi", label: "Mon profil", icon: UserRound, show: user?.role === "professionnel" },
    { href: "/dashboard", label: "Établissement", icon: LayoutDashboard, show: user?.role === "restaurateur" },
    { href: "/", label: "Accueil", icon: Home, show: !user },
    { href: "/compte", label: user ? "Compte" : "Connexion", icon: user ? UserRound : LogIn, show: true },
  ].filter((i) => i.show);
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 flex justify-center px-4 pb-[max(12px,env(safe-area-inset-bottom))] md:hidden"
      aria-label="Navigation principale"
    >
      <div className="flex w-full max-w-sm items-center justify-around rounded-full border border-white/10 bg-night/95 px-2 py-1.5 shadow-float backdrop-blur">
        {items.map(({ href, label, icon: Icon }) => {
          const active = href === "/" ? path === "/" : path.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={cx(
                "flex min-h-11 flex-1 flex-col items-center justify-center gap-0.5 rounded-full text-[11px] font-medium transition",
                active ? "text-white" : "text-white/55 hover:text-white/80",
              )}
            >
              <Icon className={cx("size-5", active && "text-coral")} />
              {label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

/* ---------- Barre du haut ---------- */
export function TopBar({ right }: { right?: React.ReactNode }) {
  const { user } = useSession();
  return (
    <header className="sticky top-0 z-30 border-b border-sand/60 bg-cream/85 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
        <Logo />
        <div className="flex items-center gap-2">
          {right}
          <nav className="hidden items-center gap-1 md:flex">
            <TopLink href="/communaute">Communauté</TopLink>
            {user?.role === "professionnel" && <TopLink href="/moi">Mon profil</TopLink>}
            {user?.role === "restaurateur" && <TopLink href="/dashboard">Établissement</TopLink>}
            <TopLink href="/compte">{user ? "Compte" : "Se connecter"}</TopLink>
          </nav>
        </div>
      </div>
    </header>
  );
}
function TopLink({ href, children }: { href: string; children: React.ReactNode }) {
  const path = usePathname() ?? "";
  return (
    <Link
      href={href}
      className={cx(
        "rounded-full px-3.5 py-2 text-sm font-medium transition",
        path.startsWith(href) ? "bg-night text-white" : "text-ink/70 hover:bg-sand/60",
      )}
    >
      {children}
    </Link>
  );
}

export function DemoBanner() {
  const { demo } = useSession();
  if (!demo) return null;
  return (
    <div className="bg-night px-4 py-1.5 text-center text-[12px] text-white/75">
      Mode démo · données d&apos;exemple, rien n&apos;est envoyé en ligne
    </div>
  );
}

export function AppFrame({ children, right, wide = false }: { children: React.ReactNode; right?: React.ReactNode; wide?: boolean }) {
  return (
    <>
      <DemoBanner />
      <TopBar right={right} />
      <main className={cx("mx-auto px-4 pb-32 pt-5 md:pb-16", wide ? "max-w-6xl" : "max-w-2xl")}>{children}</main>
      <BottomNav />
    </>
  );
}
