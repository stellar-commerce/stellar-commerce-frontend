"use client";

import { useEffect, useState } from "react";
import { use } from "react";
import { QRCodeSVG } from "qrcode.react";
import { toast } from "sonner";
import { useWallet } from "@/components/wallet/WalletProvider";
import { getPaymentLink, getPaymentStatus, verifyPayment, type PaymentLink } from "@/services/api";

interface Props {
  params: Promise<{ id: string }>;
}

export default function CheckoutPage({ params }: Props) {
  const { id } = use(params);
  const { isConnected, connect, address, kit } = useWallet();

  const [link, setLink] = useState<PaymentLink | null>(null);
  const [paid, setPaid] = useState(false);
  const [txHash, setTxHash] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch payment link details
  useEffect(() => {
    getPaymentLink(id)
      .then(setLink)
      .catch(() => setError("Payment link not found or expired."))
      .finally(() => setLoading(false));
  }, [id]);

  // Poll for payment status every 5 seconds
  useEffect(() => {
    if (paid) return;
    const interval = setInterval(async () => {
      try {
        const status = await getPaymentStatus(id);
        if (status.paid) {
          setPaid(true);
          setTxHash(status.tx_hash);
          clearInterval(interval);
        }
      } catch {
        // Silently fail on poll errors
      }
    }, 5000);
    return () => clearInterval(interval);
  }, [id, paid]);

  // Build Stellar payment URI for the wallet
  const buildStellarUri = (link: PaymentLink): string => {
    // SEP-0007 Stellar URI format
    const memo = link.memo ? `&memo=${encodeURIComponent(link.memo)}&memo_type=text` : "";
    // USDC on Stellar Testnet asset code and issuer
    const asset = "USDC:GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5";
    return `web+stellar:pay?destination=${link.merchant_id}&amount=${link.amount_usdc.toFixed(7)}&asset_code=${asset}${memo}`;
  };

  // Trigger wallet to send payment
  const handlePay = async () => {
    if (!link) return;
    if (!isConnected) {
      await connect();
      return;
    }
    if (!kit || !address) return;

    setPaying(true);
    try {
      // Build the SEP-0007 payment URI and open via wallet kit
      const uri = buildStellarUri(link);
      toast.info("Opening wallet to confirm payment…");

      // Stellar Wallets Kit: submit payment transaction
      const { result } = await kit.signAndSubmitTransaction({
        xdr: uri, // Wallet kit accepts SEP-007 URIs
        network: { passphrase: "Test SDF Network ; September 2015" },
      });

      const hash = result?.hash ?? "unknown";
      setTxHash(hash);

      // Notify backend to verify on-chain
      const status = await verifyPayment(id, hash);
      if (status.paid) {
        setPaid(true);
        toast.success("Payment confirmed!");
      } else {
        toast.info("Payment submitted. Waiting for confirmation…");
      }
    } catch (err: unknown) {
      console.error("Payment error:", err);
      toast.error("Payment failed. Please try again.");
    } finally {
      setPaying(false);
    }
  };

  // ── Render ────────────────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-stellar-500 border-t-transparent rounded-full" />
      </div>
    );
  }

  if (error || !link) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="text-center">
          <p className="text-2xl font-bold text-gray-900 mb-2">Not Found</p>
          <p className="text-gray-500">{error ?? "This payment link is invalid."}</p>
        </div>
      </div>
    );
  }

  if (paid) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-green-50 px-4">
        <div className="text-center max-w-md">
          <div className="w-20 h-20 bg-green-500 rounded-full flex items-center justify-center mx-auto mb-6">
            <span className="text-white text-4xl">✓</span>
          </div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Payment Confirmed!
          </h1>
          <p className="text-gray-500 mb-2">
            ${link.amount_usdc.toFixed(2)} USDC received successfully.
          </p>
          {txHash && (
            <p className="text-xs font-mono text-gray-400 break-all mt-4">
              TX: {txHash}
            </p>
          )}
        </div>
      </div>
    );
  }

  const stellarUri = buildStellarUri(link);

  return (
    <main className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-6">
          <div className="w-10 h-10 bg-stellar-500 rounded-xl flex items-center justify-center mx-auto mb-3">
            <span className="text-white">⭐</span>
          </div>
          <h1 className="text-xl font-bold text-gray-900">
            {link.description ?? "Payment Request"}
          </h1>
          {link.memo && (
            <p className="text-sm text-gray-500 mt-1">{link.memo}</p>
          )}
        </div>

        {/* Amount */}
        <div className="text-center mb-6">
          <p className="text-4xl font-bold text-gray-900">
            ${link.amount_usdc.toFixed(2)}
          </p>
          <p className="text-sm text-gray-500">USDC on Stellar</p>
        </div>

        {/* QR Code */}
        <div className="flex justify-center mb-6 p-4 bg-gray-50 rounded-xl">
          <QRCodeSVG
            value={stellarUri}
            size={180}
            level="M"
            includeMargin
          />
        </div>

        <p className="text-xs text-center text-gray-400 mb-4">
          Scan with any Stellar wallet, or click below
        </p>

        {/* Pay button */}
        <button
          onClick={handlePay}
          disabled={paying}
          className="w-full py-3 rounded-xl bg-stellar-500 text-white font-semibold hover:bg-stellar-600 disabled:opacity-50 transition-colors"
        >
          {paying
            ? "Processing…"
            : isConnected
            ? "Pay with Stellar"
            : "Connect Wallet to Pay"}
        </button>

        {/* Polling indicator */}
        <div className="flex items-center justify-center gap-2 mt-4 text-xs text-gray-400">
          <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
          Waiting for payment…
        </div>
      </div>
    </main>
  );
}
