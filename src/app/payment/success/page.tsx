import type { Metadata } from "next";
import { PaymentResult } from "@/components/shared/PaymentResult";

export const metadata: Metadata = {
  title: "Payment Successful",
  description: "Your CaterPro payment was completed successfully.",
  robots: { index: false, follow: false },
};

export default function PaymentSuccessPage() {
  return <PaymentResult variant="success" />;
}
