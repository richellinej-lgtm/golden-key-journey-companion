// The isolated profile has no periodic poll or legacy table events, for a foreground client_sync test only.
export const isSyncTestOnly = process.env.EXPO_PUBLIC_SYNC_TEST_ONLY === "true";
export function refreshTables(testOnly: boolean): string[] {
  return testOnly
    ? ["client_sync"]
    : ["client_sync", "trips", "itinerary_items", "trip_documents", "payments", "trip_clients", "clients"];
}
export function isRequestAccessError(code: string | undefined, status: number) {
  return code === "42501" || status === 403;
}
