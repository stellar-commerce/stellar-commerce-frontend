"use client";

import { ProtectedRoute } from "@/components/layout/ProtectedRoute";
import { PaymentLinkForm } from "@/components/payment/PaymentLinkForm";
import { PaymentLinkList } from "@/components/payment/PaymentLinkList";
import { useAuth } from "@/hooks/useAuth";

export default function DashboardPage() {
  const { merchant, address } = useAuth();

  const displayName =
    merchant?.display_name ??
    (address ? `${address.slice(0, 6)}…${address.slice(-4)}` : "Merchant");

  return (
    <ProtectedRoute>
      <div className="space-y-8">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Welcome, {displayName}
          </h1>
          <p className="text-gray-500 text-sm mt-1">
            Create payment links and accept USDC on Stellar.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Payment link builder */}
          <div className="lg:col-span-1">
            <PaymentLinkForm />
          </div>

          {/* Payment links list */}
          <div className="lg:col-span-2">
            <h2 className="font-semibold text-gray-900 mb-4">
              Your Payment Links
            </h2>
            <PaymentLinkList />
          </div>
        </div>
      </div>
    </ProtectedRoute>
  );
}
