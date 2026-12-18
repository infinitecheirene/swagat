import About from "../components/home/about";
import Hero from "../components/home/hero";
import QuoteBanner from "../components/home/quote-banner";
import SignatureDishes from "../components/home/signature-dishes";
import CTASection from "../components/cta-section";
import Testimonials from "../components/home/testimonials";

export default function Home() {
  return (
    <main>
      <Hero />
      <About />
      <QuoteBanner />
      <SignatureDishes />
      <Testimonials />
      <CTASection />
    </main>
  );
}
