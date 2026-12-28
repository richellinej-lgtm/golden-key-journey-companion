/** What to tell someone whose new password was not saved. Only a missing or ended session means the link has expired. */
export function passwordErrorMessage(error: { code?: string | undefined; name?: string | undefined; status?: number | undefined; message?: string | undefined }): string {
  if (error.code === "same_password") return "Please choose a password that is different from your current one.";
  if (error.code === "weak_password") return "Please choose a stronger password: longer, and not one that is commonly used.";
  if (error.name === "AuthSessionMissingError" || error.code === "session_not_found" || error.code === "session_expired" || error.status === 401 || error.status === 403) {
    return "This link has expired. Please request a new one.";
  }
  if (error.status === 429) return "Too many attempts. Please wait a minute and try again.";
  return "Your password could not be saved. Please try again.";
}
