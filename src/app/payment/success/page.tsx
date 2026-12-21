import type { Metadata } from "next";
import { Suspense } from "react";
import { PaymentVerification } from "@/components/payment/PaymentVerification";
import { PaymentVerifying } from "@/components/payment/PaymentVerifying";

export const metadata: Metadata = {
  title: "Payment Successful",
  description: "Verify your CaterPro booking payment result.",
  robots: { index: false, follow: false },
};

export default function PaymentSuccessPage() {
  return (
    <Suspense fallback={<PaymentVerifying />}>
      <PaymentVerification outcome="success" />
    </Suspense>
  );
}
