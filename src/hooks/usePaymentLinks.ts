"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  createPaymentLink,
  listMyPaymentLinks,
  type CreatePaymentLinkPayload,
} from "@/services/api";

export function usePaymentLinks() {
  const queryClient = useQueryClient();

  const { data: links = [], isLoading } = useQuery({
    queryKey: ["payment-links"],
    queryFn: listMyPaymentLinks,
  });

  const createMutation = useMutation({
    mutationFn: (payload: CreatePaymentLinkPayload) =>
      createPaymentLink(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["payment-links"] });
      toast.success("Payment link created!");
    },
    onError: () => {
      toast.error("Failed to create payment link.");
    },
  });

  return {
    links,
    isLoading,
    create: createMutation.mutate,
    isCreating: createMutation.isPending,
  };
}
