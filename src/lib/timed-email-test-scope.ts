/** Fail-closed first-morning scope. Change only with explicit approval of the test records; never from workflow input. */
export const TIMED_EMAIL_TEST_SCOPE = {
  tripIds: ["7b6d6014-8f7a-433b-8c42-74296714ffdc"],
  clientIds: ["16bfeb97-2830-4612-8daa-fea184e338a1"],
} as const;

export function scheduledTestRecipientAllowed(tripId: string, clientId: string): boolean {
  return TIMED_EMAIL_TEST_SCOPE.tripIds.some((id) => id === tripId)
    && TIMED_EMAIL_TEST_SCOPE.clientIds.some((id) => id === clientId);
}