import "react-native-url-polyfill/auto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import * as SecureStore from "expo-secure-store";
import { AppState, Platform } from "react-native";
import type { Database } from "./database.types";
import type { Journey, Portal } from "./model";
import { applicablePayments } from "./model";
import { isAuthenticatedApiFailure, type DeletionRequest } from "./account-deletion";
const url = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim() ?? "";
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ?? "";
// Never accept an elevated key. A legacy anon JWT is permitted only if its public role is anon.
function publicKey(value: string) {
  if (value.startsWith("sb_publishable_")) return true;
  try {
    const part = value.split(".")[1];
    if (!part) return false;
    return JSON.parse(atob(part.replace(/-/g, "+").replace(/_/g, "/"))).role === "anon";
  } catch {
    return false;
  }
}
function isHttps(value: string) {
  try {
    const u = new URL(value);
    return u.protocol === "https:" && !u.username && !u.password;
  } catch {
    return false;
  }
}
export const configured = isHttps(url) && publicKey(key);
export const allowDemo = !configured && process.env.EXPO_PUBLIC_ENABLE_DEMO !== "false";
const memory = new Map<string, string>();
// Chunk the auth session for platform keychain size limits. No private bookings are written to disk.
const secureStorage = {
  async getItem(k: string) {
    if (Platform.OS === "web") return memory.get(k) ?? null;
    const count = Number(await SecureStore.getItemAsync(k + ".count"));
    if (!count || count < 1 || count > 100) return null;
    const parts = await Promise.all(
      Array.from({ length: count }, (_, i) => SecureStore.getItemAsync(k + "." + i)),
    );
    return parts.some((p) => p === null) ? null : parts.join("");
  },
  async removeItem(k: string) {
    if (Platform.OS === "web") {
      memory.delete(k);
      return;
    }
    const count = Math.min(100, Number(await SecureStore.getItemAsync(k + ".count")) || 0);
    await SecureStore.deleteItemAsync(k + ".count");
    await Promise.all(
      Array.from({ length: count }, (_, i) => SecureStore.deleteItemAsync(k + "." + i)),
    );
  },
  async setItem(k: string, value: string) {
    if (Platform.OS === "web") {
      memory.set(k, value);
      return;
    }
    const old = Math.min(100, Number(await SecureStore.getItemAsync(k + ".count")) || 0);
    const chars = Array.from(value);
    const parts: string[] = [];
    for (let i = 0; i < chars.length; i += 350) parts.push(chars.slice(i, i + 350).join(""));
    if (parts.length > 100) throw new Error("Session too large.");
    await SecureStore.deleteItemAsync(k + ".count");
    try {
      for (let i = 0; i < parts.length; i++) await SecureStore.setItemAsync(k + "." + i, parts[i]!);
      await SecureStore.setItemAsync(k + ".count", String(parts.length));
      for (let i = parts.length; i < old; i++) await SecureStore.deleteItemAsync(k + "." + i);
    } catch (e) {
      await Promise.all(
        Array.from({ length: Math.max(old, parts.length) }, (_, i) =>
          SecureStore.deleteItemAsync(k + "." + i).catch(() => {}),
        ),
      );
      throw e;
    }
  },
};
// Match Supabase's existing default storage key; do not strand version 1.3 sessions.
const authStorageKey = configured ? `sb-${new URL(url).hostname.split(".")[0]}-auth-token` : "";
const authRejected = new Set<(token: string) => void>();
export function onAuthRejected(listener: (token: string) => void) {
  authRejected.add(listener);
  return () => { authRejected.delete(listener); };
}
export async function removeSavedSession() {
  if (authStorageKey) await secureStorage.removeItem(authStorageKey);
}
export const backend: SupabaseClient<Database> | null = configured
  ? createClient<Database>(url, key, {
      auth: {
        storage: secureStorage,
        storageKey: authStorageKey,
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
      },
      global: {
        fetch: (input, init) => {
          const headers = new Headers(
            typeof Request !== "undefined" && input instanceof Request ? input.headers : undefined,
          );
          new Headers(init?.headers).forEach((v, k) => headers.set(k, v));
          if (key.startsWith("sb_publishable_") && headers.get("Authorization") === `Bearer ${key}`)
            headers.delete("Authorization");
          headers.set("apikey", key);
          const bearer = headers.get("Authorization")?.match(/^Bearer (.+)$/i)?.[1] ?? null;
          return fetch(input, { ...init, headers }).then((response) => {
            const path = new URL(typeof input === "string" ? input : input instanceof URL ? input.href : input.url).pathname;
            if (bearer && bearer !== key && isAuthenticatedApiFailure(path, response.status, bearer)) {
              // Notify without awaiting auth methods inside a Supabase request.
              for (const listener of authRejected) setTimeout(() => listener(bearer), 0);
            }
            return response;
          });
        },
      },
    })
  : null;
export function manageRefresh() {
  if (!backend || Platform.OS === "web") return () => {};
  const client = backend;
  const sync = (s: string) => {
    if (s === "active") client.auth.startAutoRefresh();
    else client.auth.stopAutoRefresh();
  };
  sync(AppState.currentState ?? "inactive");
  const sub = AppState.addEventListener("change", sync);
  return () => {
    sub.remove();
    client.auth.stopAutoRefresh();
  };
}
const failure = (error: unknown) => {
  if (error) throw new Error("We could not load your private portal. Please try again.");
};
export async function readDeletionRequest(userId: string): Promise<DeletionRequest | null> {
  if (!backend) throw new Error("Backend is not configured.");
  const result = await backend.from("account_deletion_requests")
    .select("id,status,requested_at,handled_at,admin_note")
    .eq("user_id", userId).order("requested_at", { ascending: false }).limit(1).maybeSingle();
  if (result.error) throw new Error("Unable to check your deletion request. Please try again.");
  return result.data;
}
export async function loadPortal(userId: string): Promise<Portal> {
  if (!backend) throw new Error("Backend is not configured.");
  const client = backend;
  const me = await client
    .from("clients")
    .select("id,full_name,email,access_enabled")
    .eq("user_id", userId)
    .maybeSingle();
  failure(me.error);
  if (!me.data) throw new Error("Your invitation is not active yet. Please contact your concierge.");
  if (!me.data.access_enabled) throw new Error("Your client access is paused. Please contact your concierge.");
  const clientId = me.data.id;
  // RLS and my_locked_trips are the sole sources of journey visibility.
  const trips = await client
    .from("trips")
    .select("*")
    .eq("status", "published")
    .eq("is_template", false)
    .order("start_date");
  failure(trips.error);
  const visible = (trips.data ?? []).map((t) => t.id);
  const [items, payments, docs, experiences, requests, locked] = await Promise.all([
    visible.length
      ? client.from("itinerary_items").select("*").in("trip_id", visible)
      : { data: [], error: null },
    visible.length
      ? client.from("payments").select("*").in("trip_id", visible).order("due_date")
      : { data: [], error: null },
    visible.length
      ? client.from("trip_documents").select("*").in("trip_id", visible)
      : { data: [], error: null },
    client.from("experiences").select("*").eq("active", true).order("created_at"),
    client
      .from("experience_requests")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false }),
    client.rpc("my_locked_trips"),
  ]);
  for (const r of [items, payments, docs, experiences, requests, locked]) failure(r.error);
  // Refetch access after children are loaded so a concurrent revocation cannot leave orphaned details.
  const confirmed = visible.length ? await client.from("trips").select("id").in("id", visible).eq("status", "published").eq("is_template", false) : {data: [], error: null};
  failure(confirmed.error);
  const stillActive = await client.from("clients").select("access_enabled").eq("id", clientId).eq("user_id", userId).maybeSingle();
  failure(stillActive.error);
  if (!stillActive.data?.access_enabled) throw new Error("Your client access is paused. Please contact your concierge.");
  const allowed = new Set((confirmed.data ?? []).map((t) => t.id));
  const journeys: Journey[] = (trips.data ?? []).filter((t) => allowed.has(t.id)).map((t) => ({
    ...t,
    bookings: (items.data ?? []).filter((i) => i.trip_id === t.id),
    payments: applicablePayments((payments.data ?? []).filter((p) => p.trip_id === t.id), clientId),
    documents: (docs.data ?? []).filter((d) => d.trip_id === t.id),
  }));
  return {
    name: me.data.full_name,
    email: me.data.email,
    journeys,
    lockedJourneys: (locked.data ?? []).filter((t) => !allowed.has(t.trip_id)),
    experiences: experiences.data ?? [],
    requests: requests.data ?? [],
  };
}
export async function signedFile(path: string, kind: "image" | "document") {
  if (!backend) throw new Error("Document access is not configured.");
  const { data, error } = await backend.storage.from("trip-files").createSignedUrl(path, kind === "image" ? 300 : 60);
  if (error || !data?.signedUrl) throw new Error("That private file is currently unavailable.");
  return data.signedUrl;
}

// Do not give the native image loader a private, signed network URL. Fetch into
// memory with no-store and render an in-memory data URI; no app file is written.
export async function privateImage(path: string): Promise<string> {
  const link = await signedFile(path, "image");
  const response = await fetch(link, { cache: "no-store", headers: { "Cache-Control": "no-store" } });
  if (!response.ok) throw new Error("That private image is unavailable.");
  const type = response.headers.get("content-type")?.split(";")[0]?.toLowerCase();
  const suffix = path.split(".").pop()?.toLowerCase();
  const fallback = suffix === "png" ? "image/png" : suffix === "webp" ? "image/webp" : suffix === "gif" ? "image/gif" : "image/jpeg";
  const mime = type && /^image\/(jpeg|png|webp|gif|heic|heif|avif)$/.test(type) ? type : fallback;
  const bytes = new Uint8Array(await response.arrayBuffer());
  if (!bytes.length || bytes.length > 20 * 1024 * 1024) throw new Error("That private image is unavailable.");
  const chunks: string[] = [];
  for (let i = 0; i < bytes.length; i += 8192) chunks.push(String.fromCharCode(...bytes.subarray(i, i + 8192)));
  return `data:${mime};base64,${btoa(chunks.join(""))}`;
}
