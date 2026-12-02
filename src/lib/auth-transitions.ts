import type { AuthChangeEvent } from "@supabase/supabase-js";

// Auth subscribers run under the client's session lock. Defer every operation
// that may re-enter auth (query refetches and router loaders) until it is released.
export function deferAuthTransition(event: AuthChangeEvent, actions: {
  refreshAccess: () => void;
  refreshIdentity: () => void;
  clearIdentity: () => void;
}) {
  if (!["INITIAL_SESSION", "SIGNED_IN", "SIGNED_OUT", "USER_UPDATED"].includes(event)) return;
  return setTimeout(() => {
    if (event === "SIGNED_OUT") actions.clearIdentity();
    else if (event === "INITIAL_SESSION") actions.refreshAccess();
    else actions.refreshIdentity();
  }, 0);
}