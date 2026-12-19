import type { Metadata } from "next";
import { Suspense } from "react";
import {
  PackageDetails,
  PackageDetailsSkeleton,
} from "@/components/packages/PackageDetails";
import { Container } from "@/components/shared/Container";

export const metadata: Metadata = {
  title: "Package Details",
  description:
    "Explore the full menu, caterer details, and customer reviews for this catering package, then send a booking request for your event.",
};

export const instant = false;

async function PackageDetailsRoute({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  return <PackageDetails key={id} packageId={id} />;
}

export default function PackageDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <main className="flex-1 bg-background">
      <section className="py-8 sm:py-10 lg:py-12">
        <Container>
          <Suspense fallback={<PackageDetailsSkeleton />}>
            <PackageDetailsRoute params={params} />
          </Suspense>
        </Container>
      </section>
    </main>
  );
}
