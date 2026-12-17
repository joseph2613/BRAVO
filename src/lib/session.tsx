"use client";

// Qui est connecté ? Fournit l'utilisateur courant à toutes les pages.
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { hasSupabase, sb, siteUrl } from "./supabase";
import { DEMO_LOGIN, DEMO_USERS } from "./demo-data";
import { getProfile } from "./api";
import type { Profile, Role } from "./types";

type Session = {
  loading: boolean;
  user: Profile | null;
  demo: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, role: Role, name: string) => Promise<{ needsConfirm: boolean }>;
  signInDemo: (role: Role) => void;
  signOut: () => Promise<void>;
};

const Ctx = createContext<Session | null>(null);
const DEMO_KEY = "bravo-demo-user";

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!hasSupabase) {
      let id: string | null = null;
      try {
        id = localStorage.getItem(DEMO_KEY);
      } catch {}
      // eslint-disable-next-line react-hooks/set-state-in-effect -- lecture unique au démarrage
      setUser(id ? DEMO_USERS[id] ?? null : null);
      setLoading(false);
      return;
    }
    const load = async (uid: string | undefined) => {
      setUser(uid ? await getProfile(uid) : null);
      setLoading(false);
    };
    sb()
      .auth.getSession()
      .then(({ data }) => load(data.session?.user.id));
    const { data } = sb().auth.onAuthStateChange((_e, s) => {
      load(s?.user.id);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const signInDemo = useCallback((role: Role) => {
    const id = DEMO_LOGIN[role];
    try {
      localStorage.setItem(DEMO_KEY, id);
    } catch {}
    setUser(DEMO_USERS[id]);
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    const { error } = await sb().auth.signInWithPassword({ email, password });
    if (error) throw new Error(frenchAuthError(error.message));
  }, []);

  const signUp = useCallback(async (email: string, password: string, role: Role, name: string) => {
    const { data, error } = await sb().auth.signUp({
      email,
      password,
      options: { data: { role, display_name: name }, emailRedirectTo: `${siteUrl()}/connexion` },
    });
    if (error) throw new Error(frenchAuthError(error.message));
    return { needsConfirm: !data.session };
  }, []);

  const signOut = useCallback(async () => {
    if (hasSupabase) await sb().auth.signOut();
    try {
      localStorage.removeItem(DEMO_KEY);
    } catch {}
    setUser(null);
  }, []);

  return (
    <Ctx.Provider value={{ loading, user, demo: !hasSupabase, signIn, signUp, signInDemo, signOut }}>
      {children}
    </Ctx.Provider>
  );
}

export function useSession() {
  const s = useContext(Ctx);
  if (!s) throw new Error("useSession doit être utilisé dans <SessionProvider>");
  return s;
}

function frenchAuthError(msg: string) {
  if (/invalid login/i.test(msg)) return "E-mail ou mot de passe incorrect.";
  if (/already registered/i.test(msg)) return "Un compte existe déjà avec cet e-mail.";
  if (/password/i.test(msg)) return "Le mot de passe doit faire au moins 6 caractères.";
  return msg;
}

export const homeFor = (role: Role | undefined) =>
  role === "restaurateur" ? "/dashboard" : role === "professionnel" ? "/moi" : "/communaute";
