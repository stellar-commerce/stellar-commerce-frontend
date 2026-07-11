import axios from "axios";
import Cookies from "js-cookie";

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080",
  headers: { "Content-Type": "application/json" },
});

// Attach JWT to every request if present
api.interceptors.request.use((config) => {
  const token = Cookies.get("sc_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// ── Auth ──────────────────────────────────────────────────────────────────────

export interface ChallengeResponse {
  nonce: string;
  message: string;
  expires_at: string;
}

export interface VerifyResponse {
  token: string;
  wallet_address: string;
}

export async function getChallenge(address: string): Promise<ChallengeResponse> {
  const { data } = await api.get<ChallengeResponse>("/auth/challenge", {
    params: { address },
  });
  return data;
}

export async function verifySignature(
  address: string,
  nonce: string,
  signature: string
): Promise<VerifyResponse> {
  const { data } = await api.post<VerifyResponse>("/auth/verify", {
    address,
    nonce,
    signature,
  });
  return data;
}

// ── Merchant ──────────────────────────────────────────────────────────────────

export interface Merchant {
  id: string;
  wallet_address: string;
  display_name: string | null;
  email: string | null;
  created_at: string;
}

export async function getMe(): Promise<Merchant> {
  const { data } = await api.get<Merchant>("/merchants/me");
  return data;
}

export async function updateMe(payload: {
  display_name?: string;
  email?: string;
}): Promise<Merchant> {
  const { data } = await api.put<Merchant>("/merchants/me", payload);
  return data;
}

// ── Payment Links ─────────────────────────────────────────────────────────────

export interface PaymentLink {
  id: string;
  merchant_id: string;
  amount: number;
  amount_usdc: number;
  currency: string;
  memo: string | null;
  description: string | null;
  is_active: boolean;
  checkout_url: string;
  created_at: string;
}

export interface CreatePaymentLinkPayload {
  amount: number; // in stroops
  memo?: string;
  description?: string;
}

export async function createPaymentLink(
  payload: CreatePaymentLinkPayload
): Promise<PaymentLink> {
  const { data } = await api.post<PaymentLink>("/payment-links", payload);
  return data;
}

export async function getPaymentLink(id: string): Promise<PaymentLink> {
  const { data } = await api.get<PaymentLink>(`/payment-links/${id}`);
  return data;
}

export async function listMyPaymentLinks(): Promise<PaymentLink[]> {
  const { data } = await api.get<PaymentLink[]>("/payment-links/mine");
  return data;
}

// ── Payments ──────────────────────────────────────────────────────────────────

export interface PaymentStatus {
  payment_link_id: string;
  paid: boolean;
  tx_hash: string | null;
  confirmed_at: string | null;
  amount: number | null;
}

export async function getPaymentStatus(id: string): Promise<PaymentStatus> {
  const { data } = await api.get<PaymentStatus>(`/payments/${id}/status`);
  return data;
}

export async function verifyPayment(
  id: string,
  tx_hash: string
): Promise<PaymentStatus> {
  const { data } = await api.post<PaymentStatus>(`/payments/${id}/verify`, {
    tx_hash,
  });
  return data;
}

export default api;
