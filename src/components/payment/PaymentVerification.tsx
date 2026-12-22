"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { PaymentVerifying } from "@/components/payment/PaymentVerifying";
import { PaymentResult } from "@/components/shared/PaymentResult";
import { getApiErrorMessage } from "@/lib/data";
import {
  getTransactionIdFromSearchParams,
  verifyBookingPayment,
  type PaymentOutcomeStatus,
} from "@/lib/payments";

type PaymentPageOutcome = "success" | "fail" | "cancel";
type PaymentResultVariant =
  | "success"
  | "fail"
  | "cancel"
  | "pending"
  | "error";

interface PaymentVerificationProps {
  outcome: PaymentPageOutcome;
}

type VerificationResult =
  | {
      key: string;
      status: "verified";
      variant: PaymentResultVariant;
      reference: string;
    }
  | {
      key: string;
      status: "error";
      reference: string;
      title: string;
      description: string;
    };

function resolveVariant(
  outcome: PaymentPageOutcome,
  paymentStatus: PaymentOutcomeStatus,
): PaymentResultVariant {
  if (paymentStatus === "Paid") return "success";
  if (paymentStatus === "Pending") return "pending";
  if (outcome === "success") return "fail";
  return outcome;
}

export function PaymentVerification({ outcome }: PaymentVerificationProps) {
  const searchParams = useSearchParams();
  const transactionId = getTransactionIdFromSearchParams(searchParams);
  const validationId =
    searchParams.get("val_id")?.trim() ||
    searchParams.get("valId")?.trim() ||
    searchParams.get("validation_id")?.trim() ||
    "";
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<VerificationResult | null>(null);
  const requestKey = `${outcome}\u0000${transactionId}\u0000${validationId}\u0000${attempt}`;

  useEffect(() => {
    if (!transactionId) return;

    let active = true;

    async function verify() {
      try {
        const payment = await verifyBookingPayment(
          transactionId,
          validationId ? { val_id: validationId } : undefined,
        );

        if (!active) return;

        setResult({
          key: requestKey,
          status: "verified",
          variant: resolveVariant(outcome, payment.status),
          reference: payment.transactionId ?? transactionId,
        });

        if (payment.status === "Paid") {
          toast.success("Payment verified successfully.", {
            id: `payment-verify-${transactionId}`,
            description:
              "Your payment is confirmed and your booking record is up to date.",
          });
        }
      } catch (error) {
        if (!active) return;

        const message = getApiErrorMessage(
          error,
          "The verification request could not be completed.",
        );
        const description = `${message} Your payment has not been marked as successful. Please try again.`;

        setResult({
          key: requestKey,
          status: "error",
          reference: transactionId,
          title: "We couldn't verify this payment",
          description,
        });
        toast.error("We couldn't verify this payment", {
          id: `payment-verify-${transactionId}`,
          description,
        });
      }
    }

    void verify();

    return () => {
      active = false;
    };
  }, [outcome, requestKey, transactionId, validationId]);

  if (!transactionId) {
    if (outcome !== "success") {
      return <PaymentResult variant={outcome} />;
    }

    return (
      <PaymentResult
        variant="error"
        title="Missing transaction reference"
        description="This payment result link does not include a transaction id. Return to your booking and start the payment again."
      />
    );
  }

  if (!result || result.key !== requestKey) {
    return <PaymentVerifying />;
  }

  if (result.status === "verified") {
    return <PaymentResult variant={result.variant} reference={result.reference} />;
  }

  return (
    <PaymentResult
      variant="error"
      reference={result.reference}
      title={result.title}
      description={result.description}
      onRetry={() => setAttempt((current) => current + 1)}
    />
  );
}
