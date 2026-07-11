"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { WalletConnectButton } from "@/components/wallet/WalletConnectButton";

export default function LoginPage() {
  const { isAuthenticated, isConnected, isLoading, login } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (isAuthenticated) router.push("/dashboard");
  }, [isAuthenticated, router]);

  return (
    <main className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100 w-full max-w-md text-center">
        <div className="w-12 h-12 bg-stellar-500 rounded-xl flex items-center justify-center mx-auto mb-6">
          <span className="text-white text-xl">⭐</span>
        </div>
        <h1 className="text-2xl font-bold text-gray-900 mb-2">
          Merchant Sign In
        </h1>
        <p className="text-gray-500 mb-8">
          Connect your Stellar wallet to access your dashboard.
        </p>

        <div className="flex flex-col gap-3">
          {!isConnected ? (
            <WalletConnectButton />
          ) : (
            <button
              onClick={login}
              disabled={isLoading}
              className="w-full px-6 py-3 rounded-lg bg-stellar-500 text-white font-semibold hover:bg-stellar-600 disabled:opacity-50 transition-colors"
            >
              {isLoading ? "Signing in…" : "Sign in with Wallet"}
            </button>
          )}
        </div>

        <p className="text-xs text-gray-400 mt-6">
          You&apos;ll be asked to sign a message — no transaction, no fees.
        </p>
      </div>
    </main>
  );
}
