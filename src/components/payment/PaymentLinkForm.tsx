"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { usePaymentLinks } from "@/hooks/usePaymentLinks";

const STROOPS_PER_USDC = 10_000_000;

const schema = z.object({
  amount_usdc: z
    .number({ invalid_type_error: "Enter a valid amount" })
    .positive("Amount must be positive")
    .max(100_000, "Maximum 100,000 USDC"),
  memo: z.string().max(256).optional(),
  description: z.string().max(512).optional(),
});

type FormValues = z.infer<typeof schema>;

export function PaymentLinkForm() {
  const { create, isCreating } = usePaymentLinks();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  const onSubmit = (values: FormValues) => {
    create(
      {
        amount: Math.round(values.amount_usdc * STROOPS_PER_USDC),
        memo: values.memo || undefined,
        description: values.description || undefined,
      },
      { onSuccess: () => reset() }
    );
  };

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      className="bg-white border border-gray-100 rounded-xl p-6 shadow-sm"
    >
      <h2 className="font-semibold text-gray-900 mb-4">Create Payment Link</h2>

      <div className="space-y-4">
        {/* Amount */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Amount (USDC)
          </label>
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">
              $
            </span>
            <input
              type="number"
              step="0.01"
              min="0.01"
              {...register("amount_usdc", { valueAsNumber: true })}
              placeholder="10.00"
              className="w-full pl-8 pr-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-stellar-500"
            />
          </div>
          {errors.amount_usdc && (
            <p className="text-xs text-red-500 mt-1">{errors.amount_usdc.message}</p>
          )}
        </div>

        {/* Memo */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Memo <span className="text-gray-400">(optional)</span>
          </label>
          <input
            type="text"
            {...register("memo")}
            placeholder="Invoice #001"
            className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-stellar-500"
          />
        </div>

        {/* Description */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Description <span className="text-gray-400">(optional)</span>
          </label>
          <textarea
            {...register("description")}
            placeholder="Payment for web design services"
            rows={2}
            className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-stellar-500 resize-none"
          />
        </div>

        <button
          type="submit"
          disabled={isCreating}
          className="w-full py-2.5 rounded-lg bg-stellar-500 text-white font-semibold hover:bg-stellar-600 disabled:opacity-50 transition-colors"
        >
          {isCreating ? "Creating…" : "Create Payment Link"}
        </button>
      </div>
    </form>
  );
}
