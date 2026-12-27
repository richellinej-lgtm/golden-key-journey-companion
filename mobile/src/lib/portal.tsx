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
import { allowDemo, backend, loadPortal, manageRefresh, onAuthRejected, readDeletionRequest, removeSavedSession } from "./backend";
import { canRequestDeletion, isDuplicateDeletion, type DeletionRequest } from "./account-deletion";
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
  isCurrentUser: (uid: string) => boolean;
  enterDemo: () => void;
  refresh: () => Promise<void>;
  deletion: DeletionRequest | null;
  deletionReady: boolean;
  deletionError: string | null;
  refreshDeletion: () => Promise<DeletionRequest | null>;
  requestDeletion: (password: string, reason: string) => Promise<"received" | "pending">;
  withdrawDeletion: () => Promise<boolean>;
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
  const [deletion, setDeletion] = useState<DeletionRequest | null>(null);
  const [deletionReady, setDeletionReady] = useState(false);
  const [deletionError, setDeletionError] = useState<string | null>(null);
  const generation = useRef(0);
  const deletionGeneration = useRef(0);
  const sessionRef = useRef<Session | null>(null);
  const blocked = useRef(false);
  const clearing = useRef<Promise<void> | null>(null);
  const authUser = useRef<string | undefined>(undefined);
  const userId = session?.user.id;
  const clearSession = useCallback((): Promise<void> => {
    if (clearing.current) return clearing.current;
    blocked.current = true;
    authUser.current = undefined;
    sessionRef.current = null;
    ++generation.current;
    ++deletionGeneration.current;
    setData(null);
    setDeletion(null);
    setDeletionReady(false);
    setDeletionError(null);
    setError(null);
    setLoading(false);
    setDemo(false);
    setSession(null);
    const work = (async () => {
      try {
        if (backend) {
          // A deleted account can have an already-issued token. Never keep it locally.
          await backend.auth.stopAutoRefresh();
          await backend.auth.signOut({ scope: "local" });
        }
      } finally {
        await removeSavedSession();
      }
    })();
    clearing.current = work;
    void work.finally(() => {
      if (clearing.current === work) clearing.current = null;
    }).catch(() => {});
    return work;
  }, []);
  useEffect(() => onAuthRejected((token) => {
    if (sessionRef.current?.access_token === token) void clearSession().catch(() => {});
  }), [clearSession]);
  const refreshDeletion = useCallback(async (): Promise<DeletionRequest | null> => {
    const uid = sessionRef.current?.user.id;
    if (!uid || blocked.current) return null;
    const dg = ++deletionGeneration.current;
    try {
      const row = await readDeletionRequest(uid);
      if (sessionRef.current?.user.id !== uid || blocked.current) return null;
      // Completion forces sign-out even if an overlapping newer status read is pending.
      if (row?.status === "completed") {
        void clearSession().catch(() => {});
        return row;
      }
      if (dg === deletionGeneration.current) {
        setDeletion(row);
        setDeletionReady(true);
        setDeletionError(null);
      }
      return row;
    } catch {
      if (dg === deletionGeneration.current && sessionRef.current?.user.id === uid) {
        setDeletionReady(false);
        setDeletionError("Unable to check your deletion request. Please try again.");
      }
      return null;
    }
  }, [clearSession]);
  useEffect(() => {
    if (!backend) return;
    const client = backend;
    const cleanup = manageRefresh();
    const sub = client.auth.onAuthStateChange((_event, next) => {
      if (blocked.current && next) return;
      sessionRef.current = next;
      if (authUser.current !== next?.user.id) {
        authUser.current = next?.user.id;
        ++generation.current;
        ++deletionGeneration.current;
        setData(null);
        setDeletion(null);
        setDeletionError(null);
        setDeletionReady(false);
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
      const request = await refreshDeletion();
      if (request?.status === "completed" || blocked.current || sessionRef.current?.user.id !== userId || g !== generation.current) return;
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
  }, [userId, demo, refreshDeletion]);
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
    if (clearing.current) await clearing.current.catch(() => {});
    blocked.current = false;
    const { error } = await backend.auth.signInWithPassword({ email: email.trim(), password });
    if (error) throw new Error("Unable to sign in. Check your invited email and password.");
    if (AppState.currentState !== "background") await backend.auth.startAutoRefresh();
  }
  async function signOut() {
    await clearSession();
  }
  async function requestDeletion(password: string, reason: string): Promise<"received" | "pending"> {
    const current = sessionRef.current;
    if (!backend || !current?.user.email || blocked.current) throw new Error("Please sign in again.");
    if (reason.length > 1000) throw new Error("Enter a reason of no more than 1000 characters.");
    const uid = current.user.id;
    const latest = await readDeletionRequest(uid);
    if (latest?.status === "completed") {
      void clearSession().catch(() => {});
      throw new Error("Please sign in again.");
    }
    if (!canRequestDeletion(latest?.status ?? null)) {
      await refreshDeletion();
      return "pending";
    }
    if (blocked.current || sessionRef.current?.user.id !== uid) throw new Error("Please sign in again.");
    const confirmed = await backend.auth.signInWithPassword({ email: current.user.email, password });
    if (confirmed.error || confirmed.data.user?.id !== uid) {
      throw new Error("That password is not correct.");
    }
    if (blocked.current || sessionRef.current?.user.id !== uid) throw new Error("Please sign in again.");
    // The database fills user_id, status and dates; this is only a request.
    const result = await backend.from("account_deletion_requests").insert({ reason: reason.trim() || null });
    if (result.error) {
      if (isDuplicateDeletion(result.error.code, result.status)) {
        await refreshDeletion();
        return "pending";
      }
      throw new Error("Your request could not be recorded. Please try again or contact your concierge.");
    }
    await refreshDeletion();
    return "received";
  }
  async function withdrawDeletion(): Promise<boolean> {
    if (!backend || !sessionRef.current || blocked.current) throw new Error("Please sign in again.");
    const result = await backend.rpc("withdraw_my_deletion_request");
    if (result.error) throw new Error("Your request could not be withdrawn. Please try again or contact your concierge.");
    await refreshDeletion();
    return result.data === true;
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
        isCurrentUser: (uid) => !blocked.current && sessionRef.current?.user.id === uid,
        enterDemo: () => {
          if (allowDemo) setDemo(true);
        },
        refresh,
        deletion,
        deletionReady,
        deletionError,
        refreshDeletion,
        requestDeletion,
        withdrawDeletion,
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
