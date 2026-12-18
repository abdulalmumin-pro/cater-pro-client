import { Categories } from "@/components/home/Categories";
import { Hero } from "@/components/home/Hero";
import { HowItWorks } from "@/components/home/HowItWorks";
import { PartnerCta } from "@/components/home/PartnerCta";
import { WhyChoose } from "@/components/home/WhyChoose";

export default function Home() {
  return (
    <main className="flex-1">
      <Hero />
      <HowItWorks />
      <Categories />
      <WhyChoose />
      <PartnerCta />
    </main>
  );
}
