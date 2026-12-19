import type { Metadata } from "next";
import { PaymentResult } from "@/components/shared/PaymentResult";

export const metadata: Metadata = {
  title: "Payment Failed",
  description: "Your CaterPro payment could not be completed.",
  robots: { index: false, follow: false },
};

export default function PaymentFailPage() {
  return <PaymentResult variant="fail" />;
}
