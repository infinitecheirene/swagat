import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

const facts = [
  { label: "Find us", value: "Rada Street, San Lorenzo, Makati" },
  { label: "The kitchen", value: "Tandoor, dum and slow curries" },
  { label: "Good for", value: "Dinners, parties and banquets" },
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
  {
    title: "Simmered until it agrees.",
    copy: "Our masalas are ground fresh and cooked low and slow, so the onions, tomatoes and spices turn into one sauce instead of a list of ingredients.",
    align: "md:justify-start",
  },
];

const kitchenDay = [
  {
    when: "Morning",
    title: "Spices are toasted and ground",
    copy: "Whole spices go into the pan, then the grinder. Nothing starts from a packet.",
  },
  {
    when: "Afternoon",
    title: "Marinades go on",
    copy: "Meat and paneer rest in yoghurt and spice so the flavor reaches the middle.",
  },
  {
    when: "Before service",
    title: "The tandoor is lit",
    copy: "The clay oven needs time to come up to heat. We don't rush it.",
  },
  {
    when: "During service",
    title: "Biryani is sealed to order",
    copy: "Each pot is closed and finished over dum, then opened at your table.",
  },
];

const gatherings = [
  {
    title: "Dinner for two",
    copy: "A quiet table, a basket of naan and nowhere to be.",
  },
  {
    title: "Family and friends",
    copy: "Order for the middle of the table and pass everything around.",
  },
  {
    title: "Parties and banquets",
    copy: "Set menus and group seating for birthdays, reunions and company dinners.",
  },
];

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8A33D]";

export default function AboutPage() {
  return (
    <main className="bg-[#240a08] pt-8 text-[#F4E6D0]">
      {/* HERO */}
      <section className="bg-[#F4E6D0] text-[#240a08]">
        <div className="mx-auto grid max-w-[1400px] items-center gap-14 px-5 py-14 md:grid-cols-12 md:gap-10 md:px-10 md:py-20 lg:py-24">
          <div className="md:col-span-6 lg:col-span-7">
            <h1 className="font-display text-[clamp(3.2rem,8.5vw,7.5rem)] font-semibold leading-[0.95] tracking-tight">
              Tradition,
              <br />
              served alive.
            </h1>

            <p className="mt-8 max-w-xl text-lg leading-relaxed">
              Swagat at Rada brings together the warmth of Indian hospitality and the
              confidence of modern dining, in the middle of Rada Street.
            </p>

            <dl className="mt-10 grid gap-6 border-t border-[#240a08]/20 pt-6 sm:grid-cols-3 md:grid-cols-1 xl:grid-cols-3">
              {facts.map((f) => (
                <div key={f.label}>
                  <dt className="text-md uppercase font-medium text-[#8a4f0c]">{f.label}</dt>
                  <dd className="mt-1 leading-snug">{f.value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="md:col-span-6 lg:col-span-5">
            <div className="relative mx-auto w-full max-w-md px-3 pt-3">
              <div
                aria-hidden
                className="pointer-events-none absolute inset-0 rounded-t-[999px] border border-[#8a4f0c]/50"
              />
              <div className="relative aspect-[4/5] overflow-hidden rounded-t-[999px] bg-[#331412]">
                <Image
                  src="/banner/hero-banner.png"
                  alt="The Swagat dining room"
                  fill
                  priority
                  className="object-cover object-center"
                  sizes="(max-width: 768px) 90vw, 28rem"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* WELCOME */}
      <section className="relative overflow-hidden border-t border-[#F4E6D0]/15">
        {/* Decorative "swagat" in Devanagari, sits behind the content */}
        <span
          aria-hidden
          lang="hi"
          className="pointer-events-none absolute select-none text-[clamp(7rem,26vw,18rem)] md:text-[clamp(6rem,26vw,19rem)] font-semibold leading-none text-[#E8A33D]/[0.09] right-8 md:-top-8 md:right-8"
        >
          स्वागत
        </span>

        <div className="relative mx-auto max-w-[1400px] px-5 py-20 md:px-10 md:py-28">
          <h2 className="font-display text-[clamp(3rem,7vw,5rem)]  md:text-[clamp(2rem,7vw,4rem)] font-medium leading-[0.98] tracking-tight uppercase">
            Swagat means<span className="text-[#ff9900] font-semibold">{" "}welcome.</span>
          </h2>

          <p className="mt-8 max-w-2xl font-display text-[clamp(1.4rem,2.4vw,1.5rem)] leading-snug text-[#F4E6D0]">
            Indian hospitality starts before the food does.
          </p>

          {/* The three gestures from the copy, set as the focus of the section */}
          <ul className="mt-6 grid gap-x-10 gap-y-8 md:grid-cols-3">
            {["A seat.", "A glass of water.", "A plate pushed toward you."].map(
              (gesture) => (
                <li key={gesture} className="border-t-2 border-[#9a5b0f] pt-5">
                  <span className="font-display text-xl md:text-3xl leading-tight">
                    {gesture}
                  </span>
                </li>
              ),
            )}
          </ul>
        </div>
      </section>

      {/* FROM THE KITCHEN: fixed background, panels scroll over it */}
      <section
        aria-label="From the kitchen"
        className="relative [clip-path:inset(0)]"
      >
        <div className="fixed inset-0 -z-10" aria-hidden>
          <Image
            src="/banner/banner-3.jpg"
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
            className={`mx-auto flex min-h-[70svh] max-w-[1200px] items-center px-5 py-4 md:py-8 md:px-10 ${panel.align}`}
          >
            <div className="max-w-xl rounded-2xl border border-[#F4E6D0]/15 bg-[#240a08]/80 p-8 backdrop-blur-sm md:p-12">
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

      {/* A DAY IN THE KITCHEN */}
      <section className="mx-auto max-w-[1400px] px-5 py-20 md:px-10 md:py-28">
        <div className="grid gap-6 md:grid-cols-12 md:items-end md:gap-10">
          <h2 className="font-display text-[clamp(3rem,4.6vw,4rem)] font-medium leading-[1.02] md:col-span-7">
            A day in the kitchen
          </h2>
          <p className="max-w-md text-md md:text-lg leading-relaxed text-[#F4E6D0]/75 md:col-span-5 md:pb-2">
            What you eat at night is mostly decided by lunchtime. Here is how the
            day builds toward your table.
          </p>
        </div>

        <ol className="mt-14 md:mt-20 lg:grid lg:grid-cols-4">
          {kitchenDay.map((step) => (
            <li
              key={step.title}
              className="relative border-l border-[#E8A33D]/50 pb-12 pl-8 last:pb-0 lg:border-l-0 lg:border-t lg:pb-0 lg:pl-0 lg:pr-10 lg:pt-8"
            >
              <span
                aria-hidden
                className="absolute -left-[7px] top-2 h-3.5 w-3.5 rounded-full bg-[#E8A33D] lg:left-0 lg:-top-[8px]"
              />
              <p className="font-display text-xl text-[#E8A33D] uppercase">{step.when}</p>
              <h3 className="mt-3 font-display text-3xl leading-tight">
                {step.title}
              </h3>
              <p className="mt-3 max-w-sm text-lg leading-relaxed text-[#F4E6D0]/70">
                {step.copy}
              </p>
            </li>
          ))}
        </ol>
      </section>

      {/* GATHERINGS */}
      <section className="bg-[#331412]">
        <div className="mx-auto max-w-[1400px] px-5 py-20 md:px-10 md:py-28">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <h2 className="max-w-2xl font-display text-[clamp(2rem,4vw,3.2rem)] font-medium leading-[1.05]">
              Room for two, or for the whole family
            </h2>
            <Link
              href="/reservations"
              className={`group inline-flex h-12 items-center gap-2 rounded-full border border-[#F4E6D0]/35 px-7 text-sm font-semibold transition-colors hover:border-[#E8A33D] hover:text-[#E8A33D] ${focusRing}`}
            >
              Plan a gathering
              <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </Link>
          </div>

          <ul className="mt-14 grid gap-x-10 gap-y-10 md:grid-cols-3">
            {gatherings.map((g) => (
              <li key={g.title} className="border-t-2 border-[#E8A33D] pt-6">
                <h3 className="font-display text-3xl">{g.title}</h3>
                <p className="mt-3 max-w-xs text-lg leading-relaxed text-[#F4E6D0]/70">
                  {g.copy}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </main>
  );
}