"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import {
  StellarWalletsKit,
  WalletNetwork,
  WalletType,
  FreighterModule,
  LobstrModule,
} from "@creit-tech/stellar-wallets-kit";

// ── Types ─────────────────────────────────────────────────────────────────────

interface WalletContextValue {
  kit: StellarWalletsKit | null;
  address: string | null;
  isConnected: boolean;
  isConnecting: boolean;
  connect: () => Promise<void>;
  disconnect: () => void;
  signMessage: (message: string) => Promise<string>;
}

// ── Context ───────────────────────────────────────────────────────────────────

const WalletContext = createContext<WalletContextValue>({
  kit: null,
  address: null,
  isConnected: false,
  isConnecting: false,
  connect: async () => {},
  disconnect: () => {},
  signMessage: async () => "",
});

// ── Provider ──────────────────────────────────────────────────────────────────

export function WalletProvider({ children }: { children: React.ReactNode }) {
  const [kit, setKit] = useState<StellarWalletsKit | null>(null);
  const [address, setAddress] = useState<string | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);

  // Initialize Stellar Wallets Kit with Freighter + LOBSTR modules
  useEffect(() => {
    const network =
      process.env.NEXT_PUBLIC_STELLAR_NETWORK === "mainnet"
        ? WalletNetwork.PUBLIC
        : WalletNetwork.TESTNET;

    const walletKit = new StellarWalletsKit({
      network,
      selectedWalletId: WalletType.FREIGHTER,
      modules: [new FreighterModule(), new LobstrModule()],
    });

    setKit(walletKit);

    // Restore session from localStorage
    const saved = localStorage.getItem("sc_address");
    if (saved) setAddress(saved);
  }, []);

  const connect = useCallback(async () => {
    if (!kit) return;
    setIsConnecting(true);
    try {
      await kit.openModal({
        onWalletSelected: async (option) => {
          kit.setWallet(option.id);
          const { address: walletAddress } = await kit.getAddress();
          setAddress(walletAddress);
          localStorage.setItem("sc_address", walletAddress);
        },
      });
    } catch (err) {
      console.error("Wallet connection failed:", err);
    } finally {
      setIsConnecting(false);
    }
  }, [kit]);

  const disconnect = useCallback(() => {
    setAddress(null);
    localStorage.removeItem("sc_address");
    localStorage.removeItem("sc_token");
  }, []);

  const signMessage = useCallback(
    async (message: string): Promise<string> => {
      if (!kit || !address) throw new Error("Wallet not connected");
      const { signedMessage } = await kit.signMessage({ message, address });
      return signedMessage;
    },
    [kit, address]
  );

  return (
    <WalletContext.Provider
      value={{ kit, address, isConnected: !!address, isConnecting, connect, disconnect, signMessage }}
    >
      {children}
    </WalletContext.Provider>
  );
}

export function useWallet() {
  return useContext(WalletContext);
}
