import { afterEach, describe, expect, it, vi } from "vitest";
import { deferAuthTransition } from "./auth-transitions";

describe("administrative auth transitions", () => {
  afterEach(() => vi.useRealTimers());
  const actions = () => ({ refreshAccess: vi.fn(), refreshIdentity: vi.fn(), clearIdentity: vi.fn() });
  it("restores admin access after initial confirmation session hydration", () => {
    vi.useFakeTimers();
    const a = actions();
    deferAuthTransition("INITIAL_SESSION", a);
    expect(a.refreshAccess).not.toHaveBeenCalled();
    vi.runAllTimers();
    expect(a.refreshAccess).toHaveBeenCalledTimes(1);
  });
  it("refreshes signed-in identity only after releasing the auth callback lock", () => {
    vi.useFakeTimers();
    const a = actions();
    deferAuthTransition("SIGNED_IN", a);
    expect(a.refreshIdentity).not.toHaveBeenCalled();
    vi.runAllTimers();
    expect(a.refreshIdentity).toHaveBeenCalledTimes(1);
  });
  it("clears protected state on logout without refetching private queries", () => {
    vi.useFakeTimers();
    const a = actions();
    deferAuthTransition("SIGNED_OUT", a);
    vi.runAllTimers();
    expect(a.clearIdentity).toHaveBeenCalledTimes(1);
    expect(a.refreshIdentity).not.toHaveBeenCalled();
    expect(a.refreshAccess).not.toHaveBeenCalled();
  });
  it("does not refetch or clear identity on token refresh", () => {
    vi.useFakeTimers();
    const a = actions();
    deferAuthTransition("TOKEN_REFRESHED", a);
    vi.runAllTimers();
    expect(a.refreshIdentity).not.toHaveBeenCalled();
    expect(a.clearIdentity).not.toHaveBeenCalled();
    expect(a.refreshAccess).not.toHaveBeenCalled();
  });
});