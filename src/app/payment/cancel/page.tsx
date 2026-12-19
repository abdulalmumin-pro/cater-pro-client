import type { Metadata } from "next";
import { PaymentResult } from "@/components/shared/PaymentResult";

export const metadata: Metadata = {
  title: "Payment Cancelled",
  description: "Your CaterPro payment was cancelled before completion.",
  robots: { index: false, follow: false },
};

export default function PaymentCancelPage() {
  return <PaymentResult variant="cancel" />;
}
