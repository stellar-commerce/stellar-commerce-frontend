"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";

interface ProtectedRouteProps {
  children: React.ReactNode;
}

/**
 * Wraps a page or component that requires authentication.
 * Redirects unauthenticated users to the home page.
 */
export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { isAuthenticated, isLoading, isConnected, login } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && !isConnected) {
      router.push("/");
    }
  }, [isLoading, isConnected, router]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-stellar-500 border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!isAuthenticated && isConnected) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4">
        <p className="text-gray-600">Sign in to access your dashboard.</p>
        <button
          onClick={login}
          className="px-6 py-3 rounded-lg bg-stellar-500 text-white font-semibold hover:bg-stellar-600 transition-colors"
        >
          Sign in with Wallet
        </button>
      </div>
    );
  }

  return <>{children}</>;
}
