"use client";

import Image from "next/image";
import Link from "next/link";
import CTASection from "../../components/cta-section";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  Flame,
  MapPin,
  Phone,
  Users,
  Utensils,
} from "lucide-react";

/*
  Palette
  oxblood  #240a08  page
  clay     #331412  raised sections
  saffron  #E8A33D  accent + visit band
  parchment #F4E6D0 text
*/

const slides = [
  {
    src: "/hero-banner.png",
    alt: "The Swagat dining room",
  },
  {
    src: "/kitchen.png",
    alt: "Spices and dishes from the Swagat kitchen",
  },
  {
    src: "/biryani.png",
    alt: "Biryani sealed and cooked over dum",
  },
  {
    src: "/tikka.png",
    alt: "Tikka charred in the tandoor",
  },
];

const INTERVAL = 5000;

const pillars = [
  {
    icon: Flame,
    title: "The tandoor",
    copy: "Clay oven, high heat. Breads and kebabs blistered to order.",
  },
  {
    icon: Utensils,
    title: "Slow curries",
    copy: "Masalas ground and simmered until every spice finds its place.",
  },
  {
    icon: Users,
    title: "The warm table",
    copy: "A generous dining room for long dinners, parties and banquets.",
  },
];

const scrollPanels = [
  {
    title: "Sealed, then left alone.",
    copy: "Our biryani is sealed and cooked over dum, so the rice and the meat finish together in their own steam. Opening the pot at the table is part of the meal.",
    align: "md:justify-start",
  },
  {
    title: "Charred in the tandoor.",
    copy: "Tikka goes in marinated and comes out with a smoky crust, cooked in a clay oven that runs hot all service.",
    align: "md:justify-end",
  },
];

export default function AboutPage() {
  const [index, setIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  const touchStart = useRef<number | null>(null);

  const go = useCallback(
    (next: number) => setIndex((next + slides.length) % slides.length),
    [],
  );

  // Respect reduced-motion: no autoplay
  useEffect(() => {
    setReduceMotion(
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    );
  }, []);

  // Automatic slideshow: advances on its own, pauses while hovered
  useEffect(() => {
    if (reduceMotion || hovered) return;
    const timer = setTimeout(() => go(index + 1), INTERVAL);
    return () => clearTimeout(timer);
  }, [index, hovered, reduceMotion, go]);

  return (
    <main className="bg-[#240a08] pt-8 text-[#F4E6D0]">
      {/* HERO */}
      <section className="mx-auto grid max-w-[1400px] items-center gap-12 px-5 py-14 md:grid-cols-12 md:gap-10 md:px-10 md:py-20 lg:py-24">
        <div className="md:col-span-7">
          <h1 className="font-display text-[clamp(3.2rem,8.5vw,7.5rem)] font-semibold leading-[0.95] tracking-tight">
            Tradition,
            <br />
            served alive.
          </h1>

          <p className="mt-8 max-w-lg text-lg leading-relaxed text-[#F4E6D0]/80">
            Swagat at Rada brings together the warmth of Indian hospitality and
            the confidence of modern dining, in the middle of Legazpi Village.
          </p>

          <div className="mt-10 flex flex-wrap gap-3">
            <Link
              href="/menu"
              className="group inline-flex h-12 items-center gap-2 rounded-full bg-[#E8A33D] px-7 text-sm font-semibold text-[#240a08] transition-colors hover:bg-[#F4E6D0] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8A33D]"
            >
              Explore the menu
              <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </Link>
            <Link
              href="/reservation"
              className="inline-flex h-12 items-center rounded-full border border-[#F4E6D0]/35 px-7 text-sm font-semibold transition-colors hover:border-[#E8A33D] hover:text-[#E8A33D] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8A33D]"
            >
              Book a table
            </Link>
          </div>
        </div>

        {/* Arched gallery: the one memorable element */}
        <div
          className="md:col-span-5"
          aria-roledescription="carousel"
          aria-label="Swagat at Rada gallery"
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
          onTouchStart={(e) => (touchStart.current = e.touches[0].clientX)}
          onTouchEnd={(e) => {
            if (touchStart.current === null) return;
            const diff = e.changedTouches[0].clientX - touchStart.current;
            if (Math.abs(diff) > 50) go(index + (diff < 0 ? 1 : -1));
            touchStart.current = null;
          }}
        >
          <div className="relative mx-auto w-full max-w-md">
            <div
              aria-hidden
              className="pointer-events-none absolute -inset-3 rounded-t-[999px] border border-[#E8A33D]/50"
            />
            <div className="relative aspect-[4/5] overflow-hidden rounded-t-[999px] bg-[#331412]">
              {slides.map((slide, i) => (
                <div
                  key={slide.src}
                  role="group"
                  aria-roledescription="slide"
                  aria-label={`${i + 1} of ${slides.length}`}
                  aria-hidden={i !== index}
                  className={`absolute inset-0 transition-opacity duration-1000 ease-in-out motion-reduce:transition-none ${
                    i === index ? "opacity-100" : "opacity-0"
                  }`}
                >
                  <Image
                    src={slide.src}
                    alt={slide.alt}
                    fill
                    priority={i === 0}
                    className="object-cover object-center"
                    sizes="(max-width: 768px) 90vw, 28rem"
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
      
      <section
        aria-label="From the kitchen"
        className="relative [clip-path:inset(0)]"
      >
        <div className="fixed inset-0 -z-10" aria-hidden>
          <Image
            src="/banner.jpg"
            alt=""
            fill
            className="object-cover object-center"
            sizes="100vw"
          />
          <div className="absolute inset-0 bg-[#240a08]/60" />
        </div>

        {scrollPanels.map((panel) => (
          <div
            key={panel.title}
            className={`mx-auto flex min-h-[20svh] max-w-[1200px] items-center px-5 md:px-10 ${panel.align}`}
          >
            <div className="max-w-xl rounded-2xl border border-[#F4E6D0]/15 bg-[#240a08]/75 p-8 backdrop-blur-sm md:p-12 my-8">
              <h2 className="font-display text-[clamp(2rem,4vw,3.2rem)] font-medium leading-[1.1]">
                {panel.title}
              </h2>
              <p className="mt-5 text-lg leading-[1.7] text-[#F4E6D0]/80">
                {panel.copy}
              </p>
            </div>
          </div>
        ))}
      </section>

      {/* WHAT WE HOLD ON TO */}
      <section className="mx-auto max-w-[1400px] px-5 py-16 md:px-10 md:py-28">
        <h2 className="font-display text-[clamp(2rem,4vw,3.2rem)] font-medium leading-[1.05]">
          What we hold on to
        </h2>

        <ul className="mt-12 border-b border-[#F4E6D0]/15">
          {pillars.map(({ icon: Icon, title, copy }) => (
            <li
              key={title}
              className="grid items-baseline gap-3 border-t border-[#F4E6D0]/15 py-8 md:grid-cols-12 md:gap-10 md:py-10"
            >
              <div className="flex items-center gap-4 md:col-span-6">
                <Icon className="h-6 w-6 shrink-0 text-[#E8A33D]" aria-hidden />
                <h3 className="font-display text-3xl md:text-4xl">{title}</h3>
              </div>
              <p className="max-w-md text-lg leading-relaxed text-[#F4E6D0]/70 md:col-span-6">
                {copy}
              </p>
            </li>
          ))}
        </ul>
      </section>

      <CTASection />
    </main>
  );
}