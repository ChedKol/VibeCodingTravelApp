"use client";

import * as React from "react";

import Link from "next/link";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

const SCREENS = [
  {
    emoji: "🌍",
    title: "Discover hidden gems around the world",
    subtitle:
      "Real spots from real travelers — cafés, nature, nightlife and more.",
  },
  {
    emoji: "✈️",
    title: "See places through travelers, not tourists",
    subtitle: "Skip the brochures. Explore destinations the way locals do.",
  },
  {
    emoji: "✨",
    title: "Follow locations. Save places. Explore vibes.",
    subtitle: "Build your travel wishlist and find your next adventure.",
  },
];

export default function WelcomePage() {
  const [index, setIndex] = React.useState(0);
  const scrollerRef = React.useRef<HTMLDivElement>(null);

  const goTo = (i: number) => {
    const clamped = Math.max(0, Math.min(SCREENS.length - 1, i));
    const el = scrollerRef.current;
    if (el) {
      el.scrollTo({ left: clamped * el.clientWidth, behavior: "smooth" });
    }
    setIndex(clamped);
  };

  const onScroll = () => {
    const el = scrollerRef.current;
    if (!el) return;
    const i = Math.round(el.scrollLeft / el.clientWidth);
    if (i !== index) setIndex(i);
  };

  const isLast = index === SCREENS.length - 1;

  return (
    <main className="flex min-h-dvh flex-col">
      <div className="flex items-center justify-end px-5 py-4">
        <Button asChild variant="ghost" size="sm">
          <Link href="/register">Skip</Link>
        </Button>
      </div>

      <div
        ref={scrollerRef}
        onScroll={onScroll}
        className="no-scrollbar flex flex-1 snap-x snap-mandatory overflow-x-auto"
      >
        {SCREENS.map((s) => (
          <section
            key={s.title}
            className="flex min-w-full snap-center flex-col items-center justify-center gap-6 px-8 text-center"
          >
            <div className="flex h-32 w-32 items-center justify-center rounded-full bg-secondary text-6xl">
              {s.emoji}
            </div>
            <div className="space-y-3">
              <h1 className="text-2xl font-bold leading-tight">{s.title}</h1>
              <p className="text-balance text-muted-foreground">
                {s.subtitle}
              </p>
            </div>
          </section>
        ))}
      </div>

      <div className="flex justify-center gap-2 py-6">
        {SCREENS.map((s, i) => (
          <button
            key={s.title}
            aria-label={`Go to screen ${i + 1}`}
            onClick={() => goTo(i)}
            className={cn(
              "h-2 rounded-full transition-all",
              i === index ? "w-6 bg-primary" : "w-2 bg-border",
            )}
          />
        ))}
      </div>

      <div className="flex flex-col gap-3 px-6 pb-10">
        {isLast ? (
          <>
            <Button asChild size="lg">
              <Link href="/register">Get started</Link>
            </Button>
            <Button asChild variant="ghost">
              <Link href="/login">I already have an account</Link>
            </Button>
          </>
        ) : (
          <Button size="lg" onClick={() => goTo(index + 1)}>
            Next
          </Button>
        )}
      </div>
    </main>
  );
}
