import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { Session } from "@supabase/supabase-js";
import { AppState } from "react-native";
import { allowDemo, backend, loadPortal, manageRefresh } from "./backend";
import { demoPortal } from "./demo";
import { refreshTables, isSyncTestOnly, isRequestAccessError } from "./security-policy";
import type { Portal, Request } from "./model";
type Context = {
  session: Session | null;
  demo: boolean;
  ready: boolean;
  data: Portal | null;
  loading: boolean;
  error: string | null;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  enterDemo: () => void;
  refresh: () => Promise<void>;
  requestExperience: (
    experienceId: string,
    tripId: string | null,
    date: string | null,
    guests: number,
    notes: string,
  ) => Promise<void>;
};
const PortalContext = createContext<Context | null>(null);
export function PortalProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null),
    [demo, setDemo] = useState(false),
    [ready, setReady] = useState(!backend);
  const [data, setData] = useState<Portal | null>(null),
    [loading, setLoading] = useState(false),
    [error, setError] = useState<string | null>(null);
  const generation = useRef(0);
  const authUser = useRef<string | undefined>(undefined);
  const userId = session?.user.id;
  useEffect(() => {
    if (!backend) return;
    const client = backend;
    const cleanup = manageRefresh();
    const sub = client.auth.onAuthStateChange((_event, next) => {
      if (authUser.current !== next?.user.id) {
        authUser.current = next?.user.id;
        ++generation.current;
        setData(null);
      }
      setSession(next);
      setReady(true);
    });
    return () => {
      sub.data.subscription.unsubscribe();
      cleanup();
    };
  }, []);
  const refresh = useCallback(async () => {
    if (demo) return;
    if (!userId) {
      setData(null);
      return;
    }
    const g = ++generation.current;
    setLoading(true);
    setError(null);
    try {
      const result = await loadPortal(userId);
      if (g === generation.current) setData(result);
    } catch (e) {
      if (g === generation.current) {
        setData(null);
        setError(e instanceof Error ? e.message : "Unable to open your journey.");
      }
    } finally {
      if (g === generation.current) setLoading(false);
    }
  }, [userId, demo]);
  useEffect(() => {
    ++generation.current;
    setData(demo ? demoPortal : null);
    setError(null);
    setLoading(false);
    if (userId && !demo) void refresh();
    return () => {
      ++generation.current;
    };
  }, [userId, demo, refresh]);
  useEffect(() => {
    if (!backend || !userId || demo) return;
    const client = backend;
    let timeout: ReturnType<typeof setTimeout> | undefined;
    let alive = true;
    const invalidate = () => {
      if (!alive) return;
      ++generation.current;
      setData(null);
      if (timeout) clearTimeout(timeout);
      timeout = setTimeout(() => { if (alive && AppState.currentState !== "background") void refresh(); }, 400);
    };
    const channel = client.channel(`private-portal-${userId}-${Date.now()}`);
    for (const table of refreshTables(isSyncTestOnly)) {
      // Never render event data. Refetch through RLS, including on DELETE or access changes.
      channel.on("postgres_changes", { event: "*", schema: "public", table }, invalidate);
    }
    channel.subscribe((status) => { if (status === "SUBSCRIBED") invalidate(); });
    const appState = AppState.addEventListener("change", (state) => {
      if (state === "active") invalidate();
      else if (state === "background") {
        if (timeout) clearTimeout(timeout);
        ++generation.current;
        setData(null);
      }
    });
    // A foreground poll covers connection loss and events not delivered due to RLS.
    const poll = setInterval(() => {
      if (!isSyncTestOnly && AppState.currentState === "active") void refresh();
    }, 30000);
    return () => {
      alive = false;
      if (timeout) clearTimeout(timeout);
      clearInterval(poll);
      appState.remove();
      void client.removeChannel(channel);
    };
  }, [userId, demo, refresh]);
  async function signIn(email: string, password: string) {
    if (!backend) throw new Error("The live portal is not configured in this build.");
    const { error } = await backend.auth.signInWithPassword({ email: email.trim(), password });
    if (error) throw new Error("Unable to sign in. Check your invited email and password.");
  }
  async function signOut() {
    ++generation.current;
    setData(null);
    setDemo(false);
    setError(null);
    if (backend) {
      const { error } = await backend.auth.signOut({ scope: "local" });
      if (error) throw new Error("Unable to sign out. Please retry.");
    }
    setSession(null);
  }
  async function requestExperience(
    experienceId: string,
    tripId: string | null,
    date: string | null,
    guests: number,
    notes: string,
  ) {
    if (!Number.isInteger(guests) || guests < 1 || guests > 100)
      throw new Error("Enter between 1 and 100 guests.");
    if (
      date &&
      (!/^\d{4}-\d{2}-\d{2}$/.test(date) ||
        Number.isNaN(Date.parse(date)) ||
        new Date(date + "T00:00:00Z").toISOString().slice(0, 10) !== date)
    )
      throw new Error("Enter a valid date as YYYY-MM-DD.");
    if (demo) {
      const request: Request = {
        id: "demo-" + Date.now(),
        created_at: new Date().toISOString(),
        experience_id: experienceId,
        trip_id: tripId,
        preferred_date: date,
        guests,
        notes: notes || null,
        status: "new",
        user_id: "demo",
      };
      setData((p) => (p ? { ...p, requests: [request, ...p.requests] } : p));
      return;
    }
    if (!backend || !session) throw new Error("Please sign in again.");
    const { error, status } = await backend.from("experience_requests").insert({
      experience_id: experienceId,
      trip_id: tripId,
      preferred_date: date,
      guests,
      notes: notes || null,
      user_id: session.user.id,
    });
    if (error) {
      if (isRequestAccessError(error.code, status)) {
        await refresh();
        throw new Error("This request could not be sent");
      }
      throw new Error("Unable to submit your request. Please try again.");
    }
    await refresh();
  }
  return (
    <PortalContext.Provider
      value={{
        session,
        demo,
        ready,
        data,
        loading,
        error,
        signIn,
        signOut,
        enterDemo: () => {
          if (allowDemo) setDemo(true);
        },
        refresh,
        requestExperience,
      }}
    >
      {children}
    </PortalContext.Provider>
  );
}
export function usePortal() {
  const p = useContext(PortalContext);
  if (!p) throw new Error("Portal provider is missing.");
  return p;
}
