"use client";

import { useCallback, useEffect, useState } from "react";
import Cookies from "js-cookie";
import { toast } from "sonner";
import { useWallet } from "@/components/wallet/WalletProvider";
import {
  getChallenge,
  getMe,
  verifySignature,
  type Merchant,
} from "@/services/api";

interface AuthState {
  merchant: Merchant | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

export function useAuth() {
  const { address, isConnected, signMessage, disconnect } = useWallet();
  const [state, setState] = useState<AuthState>({
    merchant: null,
    isAuthenticated: false,
    isLoading: true,
  });

  // On mount or address change: try to restore session from cookie
  useEffect(() => {
    const token = Cookies.get("sc_token");
    if (token && address) {
      getMe()
        .then((merchant) =>
          setState({ merchant, isAuthenticated: true, isLoading: false })
        )
        .catch(() => {
          // Token expired — clear it
          Cookies.remove("sc_token");
          setState({ merchant: null, isAuthenticated: false, isLoading: false });
        });
    } else {
      setState((s) => ({ ...s, isLoading: false }));
    }
  }, [address]);

  /**
   * Full login flow:
   * 1. Request challenge from backend
   * 2. Sign the nonce with the connected wallet
   * 3. POST signature to backend → receive JWT
   * 4. Store JWT in cookie, fetch merchant profile
   */
  const login = useCallback(async () => {
    if (!address) {
      toast.error("Connect your wallet first");
      return;
    }

    setState((s) => ({ ...s, isLoading: true }));

    try {
      // Step 1: Get challenge
      const { nonce, message } = await getChallenge(address);

      // Step 2: Sign with wallet
      const signature = await signMessage(message);

      // Step 3: Verify with backend
      const { token } = await verifySignature(address, nonce, signature);

      // Step 4: Store JWT (7-day cookie)
      Cookies.set("sc_token", token, { expires: 1, sameSite: "strict" });

      // Step 5: Fetch merchant profile
      const merchant = await getMe();

      setState({ merchant, isAuthenticated: true, isLoading: false });
      toast.success("Authenticated successfully");
    } catch (err: unknown) {
      console.error("Auth error:", err);
      toast.error("Authentication failed. Please try again.");
      setState({ merchant: null, isAuthenticated: false, isLoading: false });
    }
  }, [address, signMessage]);

  const logout = useCallback(() => {
    Cookies.remove("sc_token");
    disconnect();
    setState({ merchant: null, isAuthenticated: false, isLoading: false });
    toast.info("Logged out");
  }, [disconnect]);

  return {
    ...state,
    login,
    logout,
    address,
    isConnected,
  };
}
