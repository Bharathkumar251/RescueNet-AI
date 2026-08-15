import { Nav } from '@/components/landing/Nav';
import { Hero } from '@/components/landing/Hero';
import { Features } from '@/components/landing/Features';
import { HowItWorks } from '@/components/landing/HowItWorks';
import { SupportedDisasters } from '@/components/landing/SupportedDisasters';
import { Pricing } from '@/components/landing/Pricing';
import { DeveloperApi } from '@/components/landing/DeveloperApi';
import { Faq } from '@/components/landing/Faq';
import { Footer } from '@/components/landing/Footer';

export default function LandingPage() {
  return (
    <>
      <Nav />
      <main>
        <Hero />
        <Features />
        <HowItWorks />
        <SupportedDisasters />
        <Pricing />
        <DeveloperApi />
        <Faq />
      </main>
      <Footer />
    </>
  );
}
