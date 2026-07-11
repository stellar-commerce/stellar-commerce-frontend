"use client";

import Link from "next/link";
import { useAuth } from "@/hooks/useAuth";

export function Navbar() {
  const { merchant, address, isAuthenticated, logout } = useAuth();

  return (
    <header className="border-b border-gray-200 bg-white">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
        <Link href="/dashboard" className="flex items-center gap-2 font-bold text-gray-900">
          <span className="w-7 h-7 bg-stellar-500 rounded-lg flex items-center justify-center text-white text-sm">⭐</span>
          Stellar Commerce
        </Link>

        <nav className="flex items-center gap-4">
          {isAuthenticated && (
            <>
              <Link href="/dashboard" className="text-sm text-gray-600 hover:text-gray-900">
                Dashboard
              </Link>
              <span className="text-xs font-mono text-gray-500 bg-gray-100 px-2 py-1 rounded-full">
                {(merchant?.display_name ?? address ?? "").slice(0, 8)}…
              </span>
              <button
                onClick={logout}
                className="text-sm text-gray-500 hover:text-gray-900"
              >
                Logout
              </button>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
