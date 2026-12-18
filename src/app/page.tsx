import { Categories } from "@/components/home/Categories";
import { FeaturedPackages } from "@/components/home/FeaturedPackages";
import { Hero } from "@/components/home/Hero";
import { HowItWorks } from "@/components/home/HowItWorks";
import { PartnerCta } from "@/components/home/PartnerCta";
import { Testimonials } from "@/components/home/Testimonials";
import { WhyChoose } from "@/components/home/WhyChoose";

export default function Home() {
  return (
    <main className="flex-1">
      <Hero />
      <FeaturedPackages />
      <HowItWorks />
      <Categories />
      <Testimonials />
      <WhyChoose />
      <PartnerCta />
    </main>
  );
}
