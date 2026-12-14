"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { motion } from "motion/react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { ChevronLeft, Heart, Home, LayoutGrid, LogIn, Plus, ScanLine, Star, UserRound, X } from "lucide-react";
import { initials } from "@/lib/format";
import { useSession } from "@/lib/session";
import { canPublish } from "@/lib/types";

export const cn = (...c: ClassValue[]) => twMerge(clsx(c));
export const cx = cn;

/* ---------- Marque Hapicy ---------- */
/** Icône de l'app : un smiley inspiré des pin's des années 80, en version moderne et sobre. */
export function HapicyMark({ className = "size-7", plain = false }: { className?: string; plain?: boolean }) {
  return (
    <svg viewBox={plain ? "76 76 360 360" : "0 0 512 512"} className={className} aria-hidden>
      {!plain && <rect width="512" height="512" rx="116" fill="#111" />}
      {plain && <circle cx="256" cy="256" r="180" fill="#111" />}
      <circle cx="256" cy="256" r="168" fill="#ffd23f" />
      <circle cx="256" cy="256" r="146" fill="#fff" />
      <rect x="196" y="180" width="34" height="70" rx="17" fill="#111" />
      <rect x="282" y="180" width="34" height="70" rx="17" fill="#111" />
      <path d="M178 290 Q256 380 334 290" fill="none" stroke="#111" strokeWidth="30" strokeLinecap="round" />
    </svg>
  );
}
/** Ancien nom gardé pour compatibilité. */
export const Burst = HapicyMark;

export function Logo({ href = "/", light = false, size = "md" }: { href?: string; light?: boolean; size?: "md" | "lg" }) {
  return (
    <Link href={href} className="inline-flex items-center gap-2" aria-label="Hapicy, accueil">
      <HapicyMark plain className={size === "lg" ? "size-10" : "size-8"} />
      <span
        className={cx(
          "font-display font-extrabold tracking-[-0.04em]",
          size === "lg" ? "text-[30px]" : "text-[25px]",
          light ? "text-white" : "text-ink",
        )}
      >
        hapicy
      </span>
    </Link>
  );
}

/* ---------- Avatars ---------- */
const TONES = [
  ["#ffd43b", "#111111"],
  ["#111111", "#ffd43b"],
  ["#efe9dc", "#111111"],
  ["#111111", "#ffffff"],
];
export function Avatar({
  name,
  src,
  size = 40,
  story = false,
  seen = false,
}: {
  name: string;
  src?: string | null;
  size?: number;
  /** anneau dégradé façon "story" */
  story?: boolean;
  seen?: boolean;
}) {
  const tone = TONES[[...name].reduce((s, c) => s + c.charCodeAt(0), 0) % TONES.length];
  const inner = (
    <span
      className="relative inline-grid shrink-0 place-items-center overflow-hidden rounded-full font-display font-bold"
      style={{ width: size, height: size, background: tone[0], color: tone[1], fontSize: size * 0.36 }}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" className="size-full object-cover" />
      ) : (
        initials(name)
      )}
    </span>
  );
  if (!story) return inner;
  const pad = Math.max(2, Math.round(size * 0.045));
  return (
    <span className={cx("inline-grid shrink-0 place-items-center rounded-full", seen ? "bg-sand" : "ring-story")} style={{ padding: pad }}>
      <span className="grid place-items-center rounded-full bg-paper" style={{ padding: pad }}>
        {inner}
      </span>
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
          className={i <= Math.round(value) ? "fill-amber text-amber" : "fill-sand text-sand"}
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
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "dark" | "ghost" | "soft" | "white" }) {
  return (
    <button
      {...rest}
      className={cx(
        "inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl px-5 font-display text-[15px] font-bold transition active:scale-[0.97] disabled:opacity-40",
        variant === "primary" && "bg-ink text-white shadow-[3px_3px_0_0_#ffd43b] hover:bg-black",
        variant === "dark" && "bg-ink text-white hover:bg-black",
        variant === "soft" && "bg-blush text-ink hover:bg-blush/70",
        variant === "ghost" && "bg-paper text-ink shadow-card ring-1 ring-sand/70 hover:bg-cream",
        variant === "white" && "bg-white text-black ring-[1.5px] ring-ink hover:bg-cream",
        className,
      )}
    >
      {children}
    </button>
  );
}

export function Card({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cx("rounded-3xl bg-paper shadow-card", className)}>{children}</div>;
}

/** Écran de chargement : squelette de la page (plutôt qu'une roue qui tourne). */
export function Spinner({ label = "Chargement…" }: { label?: string }) {
  return (
    <div className="grid gap-4 py-2" role="status" aria-label={label}>
      <div className="flex items-center gap-3">
        <Skel className="size-12 rounded-full" />
        <div className="grid flex-1 gap-2">
          <Skel className="h-3.5 w-1/2" />
          <Skel className="h-3 w-1/3" />
        </div>
      </div>
      <Skel className="aspect-[4/3] w-full rounded-3xl" />
      <Skel className="h-3.5 w-4/5" />
      <Skel className="h-3.5 w-3/5" />
    </div>
  );
}
export function Skel({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-xl bg-sand/70", className)} />;
}

/** Flèche retour : revient à l'écran précédent, ou à `fallback` si on arrive directement sur la page. */
export function BackButton({ fallback = "/communaute", light = false }: { fallback?: string; light?: boolean }) {
  const router = useRouter();
  return (
    <button
      onClick={() => (window.history.length > 1 ? router.back() : router.push(fallback))}
      aria-label="Retour"
      className={cn(
        "-ml-2 grid size-10 shrink-0 place-items-center rounded-full transition active:scale-90",
        light ? "bg-white/10 text-white hover:bg-white/20" : "hover:bg-sand/60",
      )}
    >
      <ChevronLeft className="size-7" strokeWidth={2.4} />
    </button>
  );
}

/** Onglets façon "Pour vous / Abonnements" (texte + soulignement). */
export function Tabs<T extends string>({
  items,
  value,
  onChange,
  className,
}: {
  items: { key: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  className?: string;
}) {
  return (
    <div className={cx("no-scrollbar flex gap-6 overflow-x-auto border-b border-sand", className)} role="tablist">
      {items.map((t) => (
        <button
          key={t.key}
          role="tab"
          aria-selected={value === t.key}
          onClick={() => onChange(t.key)}
          className={cx(
            "relative min-h-11 shrink-0 font-display text-[15px] font-bold transition",
            value === t.key ? "text-ink" : "text-muted hover:text-ink/70",
          )}
        >
          {t.label}
          {value === t.key && (
            <motion.span
              layoutId={`tab-${items.map((i) => i.key).join("")}`}
              transition={{ type: "spring", stiffness: 500, damping: 40 }}
              className="absolute inset-x-0 -bottom-px h-[3px] rounded-full bg-ink"
            />
          )}
        </button>
      ))}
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
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", k);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center" role="dialog" aria-modal aria-label={title}>
      <button className="absolute inset-0 bg-black/45 backdrop-blur-[3px]" onClick={onClose} aria-label="Fermer" />
      <div className="relative max-h-[92dvh] w-full max-w-lg animate-rise overflow-y-auto rounded-t-[28px] bg-paper px-5 pb-8 pt-3 shadow-float sm:rounded-[28px]">
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-sand sm:hidden" />
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-display text-[19px] font-extrabold tracking-tight">{title}</h2>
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
    bg: "radial-gradient(circle at 50% 45%,#7a3b22,#2a1a12 75%)",
    draw: (
      <>
        <ellipse cx="200" cy="168" rx="122" ry="118" fill="#000" opacity=".25" />
        <circle cx="200" cy="160" r="116" fill="#f7f2ea" />
        <circle cx="200" cy="160" r="90" fill="#efe5d6" />
        <circle cx="200" cy="160" r="66" fill="#e8913f" />
        <circle cx="182" cy="146" r="22" fill="#f2b56b" opacity=".8" />
        <path d="M166 192c20 11 48 11 68 0" stroke="#5a7a3a" strokeWidth="7" strokeLinecap="round" fill="none" />
        <circle cx="230" cy="140" r="8" fill="#8b2c3b" />
        <circle cx="214" cy="178" r="7" fill="#8b2c3b" />
        <circle cx="168" cy="170" r="4" fill="#fff" opacity=".7" />
      </>
    ),
  },
  vin: {
    bg: "linear-gradient(160deg,#3a1f33,#14090f)",
    draw: (
      <>
        <circle cx="300" cy="60" r="80" fill="#ff8f6b" opacity=".18" />
        <path d="M140 60h70c0 70-12 104-35 110-23-6-35-40-35-110z" fill="#fff" opacity=".9" />
        <path d="M143 108h64c-3 40-14 58-32 62-18-4-29-22-32-62z" fill="#9c1d33" />
        <rect x="172" y="170" width="6" height="74" fill="#fff" opacity=".9" />
        <rect x="145" y="240" width="60" height="8" rx="4" fill="#fff" opacity=".9" />
        <rect x="250" y="70" width="48" height="190" rx="18" fill="#1d3326" />
        <rect x="263" y="34" width="22" height="44" rx="7" fill="#1d3326" />
        <rect x="254" y="140" width="40" height="56" rx="5" fill="#f3e7d2" />
        <rect x="262" y="154" width="24" height="5" rx="2" fill="#9c1d33" />
      </>
    ),
  },
  salle: {
    bg: "linear-gradient(180deg,#ffcf7a,#e0703a)",
    draw: (
      <>
        {[60, 150, 250, 340].map((x, i) => (
          <g key={i}>
            <rect x={x - 1} y="0" width="2" height="40" fill="#3b2a20" />
            <circle cx={x} cy="52" r="15" fill="#fff8de" />
            <circle cx={x} cy="52" r="34" fill="#fff8de" opacity=".25" />
          </g>
        ))}
        <rect x="0" y="212" width="400" height="110" fill="#2d1d15" />
        {[90, 210, 325].map((x, i) => (
          <g key={i}>
            <ellipse cx={x} cy="206" rx="54" ry="12" fill="#f7f2ea" />
            <circle cx={x - 30} cy="158" r="15" fill="#2a1a14" />
            <rect x={x - 43} y="172" width="26" height="36" rx="11" fill="#2a1a14" />
            <circle cx={x + 30} cy="158" r="15" fill="#2a1a14" />
            <rect x={x + 17} y="172" width="26" height="36" rx="11" fill="#2a1a14" />
          </g>
        ))}
      </>
    ),
  },
  terrasse: {
    bg: "linear-gradient(180deg,#8ec5d0,#f2dfbd)",
    draw: (
      <>
        <circle cx="320" cy="70" r="32" fill="#fff4c9" />
        <path d="M40 122h320l-30-54H70z" fill="#ec4a2c" />
        {[70, 130, 190, 250, 310].map((x) => (
          <path key={x} d={`M${x - 30} 122q30 24 60 0`} fill="#cc3818" />
        ))}
        <rect x="196" y="122" width="8" height="130" fill="#3b2a20" />
        <ellipse cx="200" cy="252" rx="74" ry="12" fill="#3b2a20" />
        <rect x="96" y="208" width="42" height="54" rx="9" fill="#3f6b45" />
        <rect x="262" y="208" width="42" height="54" rx="9" fill="#3f6b45" />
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

/* ---------- Barre d'onglets du bas (comme une app mobile) ---------- */
export function BottomNav() {
  const { user } = useSession();
  const path = usePathname() ?? "";
  const publisher = canPublish(user?.role);
  const space =
    user?.role === "restaurateur"
      ? { href: "/dashboard", label: "Mon resto", icon: LayoutGrid }
      : user?.role === "professionnel"
        ? { href: "/moi", label: "Profil", icon: UserRound }
        : user
          ? { href: "/activite", label: "Activité", icon: Heart }
          : { href: "/", label: "Accueil", icon: Home };
  const isActive = (href: string) => (href === "/" ? path === "/" : path.startsWith(href) || (href === "/moi" && path.startsWith("/profil")));
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 border-t border-sand/80 bg-paper/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden"
      aria-label="Navigation principale"
    >
      <div className={cx("mx-auto grid h-16 max-w-md items-center", publisher || !user ? "grid-cols-5" : "grid-cols-4")}>
        <NavItem href="/communaute" label="Fil" active={isActive("/communaute")} icon={
          <svg viewBox="0 0 24 24" className="size-[26px]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"><path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" /></svg>
        } />
        <NavItem href={space.href} label={space.label} active={isActive(space.href)} icon={<space.icon className="size-[26px]" strokeWidth={2} />} />
        {(publisher || !user) && (
          <div className="grid place-items-center">
            <Link
              href={user ? "/communaute#publier" : "/inscription"}
              className="grid h-11 w-14 place-items-center rounded-2xl bg-brand text-black transition active:scale-95"
              aria-label={user ? "Publier" : "Créer un compte"}
            >
              <Plus className="size-6" strokeWidth={2.8} />
            </Link>
          </div>
        )}
        <NavItem href="/scanner" label="Scanner" active={path.startsWith("/scanner")} icon={
          <svg viewBox="0 0 24 24" className="size-[26px]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M7 12h10" /></svg>
        } />
        <NavItem
          href="/compte"
          label={user ? "Moi" : "Connexion"}
          active={isActive("/compte")}
          icon={user ? <Avatar name={user.display_name} src={user.avatar_url} size={28} /> : <LogIn className="size-[26px]" />}
        />
      </div>
    </nav>
  );
}
function NavItem({ href, label, icon, active }: { href: string; label: string; icon: React.ReactNode; active: boolean }) {
  return (
    <Link
      href={href}
      aria-label={label}
      aria-current={active ? "page" : undefined}
      className={cx("flex h-full flex-col items-center justify-center gap-0.5 text-[10.5px] font-semibold transition", active ? "text-ink" : "text-ink/45")}
    >
      <motion.span
        animate={{ scale: active ? 1.08 : 1 }}
        transition={{ duration: 0.15, ease: "easeOut" }}
        className={cx("grid place-items-center", active && "[&_svg]:stroke-[2.4]")}
      >
        {icon}
      </motion.span>
      {label}
    </Link>
  );
}

/* ---------- Barre du haut ---------- */
const ROOTS = ["/", "/communaute", "/dashboard"];
export function TopBar({ right, title }: { right?: React.ReactNode; title?: string }) {
  const { user } = useSession();
  const path = usePathname() ?? "/";
  const canGoBack = !ROOTS.includes(path.replace(/\/$/, "") || "/");
  return (
    <header className="sticky top-0 z-30 border-b border-sand/70 bg-cream/90 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-2 px-4">
        <div className="flex min-w-0 items-center gap-1">
          {canGoBack && <BackButton />}
          {title ? <span className="truncate font-display text-[19px] font-extrabold">{title}</span> : <Logo />}
        </div>
        <div className="flex items-center gap-1">
          {right}
          {path.startsWith("/communaute") && (
            <>
              <Link href="/scanner" aria-label="Scanner un QR code" className="grid size-10 place-items-center rounded-full hover:bg-sand/60 md:hidden">
                <ScanLine className="size-6" />
              </Link>
              <Link href="/activite" aria-label="Activité" className="relative grid size-10 place-items-center rounded-full hover:bg-sand/60">
                <Heart className="size-6" />
                {user && <span className="absolute right-2 top-2 size-2.5 rounded-full bg-tomato ring-2 ring-cream" />}
              </Link>
            </>
          )}
          <nav className="ml-1 hidden items-center gap-1 md:flex">
            <TopLink href="/communaute">Fil</TopLink>
            {user?.role === "professionnel" && <TopLink href="/moi">Mon profil</TopLink>}
            {user?.role === "restaurateur" && <TopLink href="/dashboard">Mon établissement</TopLink>}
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
        "rounded-full px-3.5 py-2 font-display text-sm font-bold transition",
        path.startsWith(href) ? "bg-ink text-white" : "text-ink/70 hover:bg-sand/60",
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
    <div className="flex items-center justify-center gap-2 bg-ink px-4 py-1.5 text-center text-[11.5px] font-medium text-white/80">
      <span className="size-1.5 animate-pulse rounded-full bg-coral" />
      Mode démo · données d&apos;exemple
    </div>
  );
}

export function AppFrame({
  children,
  right,
  wide = false,
  title,
  flush = false,
}: {
  children: React.ReactNode;
  right?: React.ReactNode;
  wide?: boolean;
  title?: string;
  /** contenu collé aux bords sur mobile (fil façon réseau social) */
  flush?: boolean;
}) {
  return (
    <>
      <DemoBanner />
      <TopBar right={right} title={title} />
      <main className={cx("mx-auto pb-28 pt-4 md:pb-16", wide ? "max-w-6xl" : "max-w-xl", flush ? "px-0 sm:px-4" : "px-4")}>{children}</main>
      <BottomNav />
    </>
  );
}
