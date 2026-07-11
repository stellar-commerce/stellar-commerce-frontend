"use client";

import { useState } from "react";
import { toast } from "sonner";
import { usePaymentLinks } from "@/hooks/usePaymentLinks";

export function PaymentLinkList() {
  const { links, isLoading } = usePaymentLinks();
  const [copied, setCopied] = useState<string | null>(null);

  const copy = (url: string, id: string) => {
    navigator.clipboard.writeText(url);
    setCopied(id);
    toast.success("Link copied!");
    setTimeout(() => setCopied(null), 2000);
  };

  if (isLoading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-16 bg-gray-100 rounded-xl animate-pulse" />
        ))}
      </div>
    );
  }

  if (links.length === 0) {
    return (
      <div className="text-center py-12 border-2 border-dashed border-gray-200 rounded-xl">
        <p className="text-gray-400 text-sm">No payment links yet.</p>
        <p className="text-gray-400 text-sm">Create your first one above.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {links.map((link) => (
        <div
          key={link.id}
          className="flex items-center justify-between bg-white border border-gray-100 rounded-xl px-5 py-4 shadow-sm"
        >
          <div>
            <p className="font-semibold text-gray-900">
              ${link.amount_usdc.toFixed(2)} USDC
            </p>
            {link.memo && (
              <p className="text-xs text-gray-500 mt-0.5">{link.memo}</p>
            )}
            <p className="text-xs text-gray-400 mt-0.5">
              {new Date(link.created_at).toLocaleDateString()}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <a
              href={link.checkout_url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-stellar-500 hover:underline"
            >
              View
            </a>
            <button
              onClick={() => copy(link.checkout_url, link.id)}
              className="px-3 py-1.5 text-xs bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
            >
              {copied === link.id ? "Copied!" : "Copy Link"}
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
