import Link from "next/link";
import { WalletConnectButton } from "@/components/wallet/WalletConnectButton";

export default function HomePage() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-stellar-50 to-white px-4">
      <div className="text-center max-w-2xl">
        {/* Logo */}
        <div className="mb-8 flex justify-center">
          <div className="w-16 h-16 bg-stellar-500 rounded-2xl flex items-center justify-center">
            <span className="text-white text-2xl font-bold">⭐</span>
          </div>
        </div>

        {/* Headline */}
        <h1 className="text-5xl font-bold text-gray-900 mb-4">
          Stellar Commerce
        </h1>
        <p className="text-xl text-gray-500 mb-8">
          Accept USDC on Stellar. Create payment links in seconds.
          <br />
          Open-source. Self-hosted. No middleman.
        </p>

        {/* CTA */}
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <WalletConnectButton />
          <Link
            href="/pay/demo"
            className="px-6 py-3 rounded-lg border border-gray-200 text-gray-700 font-medium hover:bg-gray-50 transition-colors"
          >
            View Demo Checkout
          </Link>
        </div>

        {/* Features */}
        <div className="mt-16 grid grid-cols-1 sm:grid-cols-3 gap-6 text-left">
          {[
            {
              icon: "🔗",
              title: "Payment Links",
              desc: "Generate shareable links for any amount.",
            },
            {
              icon: "📱",
              title: "QR Payments",
              desc: "Customers scan and pay from any Stellar wallet.",
            },
            {
              icon: "⚡",
              title: "Instant Confirmation",
              desc: "On-chain verification via Soroban contracts.",
            },
          ].map((f) => (
            <div
              key={f.title}
              className="p-6 bg-white rounded-xl border border-gray-100 shadow-sm"
            >
              <div className="text-2xl mb-2">{f.icon}</div>
              <h3 className="font-semibold text-gray-900">{f.title}</h3>
              <p className="text-sm text-gray-500 mt-1">{f.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
