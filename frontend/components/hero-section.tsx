import Link from "next/link"
import Image from "next/image"
import { ctaPrimary, ctaSecondary } from "@/components/marketing/primitives"

export function HeroSection() {
  return (
    <section
      id="hero"
      className="relative flex min-h-[100svh] flex-col items-center justify-center overflow-x-hidden bg-background px-6 pb-28 pt-28 dark:bg-black md:px-8 md:pb-36 md:pt-32"
    >
      {/* Soft brand glows. Same stacking trick as before: the copy is
          `relative`, so it paints above these absolute washes. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-1/2 h-[420px] w-[720px] max-w-[200vw] -translate-x-1/2 bg-gradient-to-b from-white/70 to-transparent blur-3xl dark:from-white/20"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-[-8%] bottom-[8%] h-[340px] w-[420px] rounded-full bg-[#e85d3b]/10 blur-3xl dark:bg-[#e85d3b]/25"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-[18%] left-[-10%] h-[300px] w-[380px] rounded-full bg-[#0066cc]/10 blur-3xl dark:bg-[#0066cc]/20"
      />

      <div className="relative flex w-full max-w-4xl flex-col items-center text-center">
        <Image
          src="/logoblack.png"
          alt="Kindly"
          width={80}
          height={80}
          priority
          className="hero-rise mb-12 h-14 w-14 dark:invert md:mb-16 md:h-16 md:w-16"
        />

        <h1 className="hero-rise text-[clamp(2rem,8.4vw,5.25rem)] leading-[1.02] tracking-[-0.045em] text-foreground dark:text-white" style={{ animationDelay: "80ms" }}>
          <span className="block whitespace-nowrap">Make a difference.</span>
          <span className="block whitespace-nowrap text-[#e85d3b]">Start today.</span>
        </h1>

        <p
          className="hero-rise mt-8 max-w-2xl text-[17px] leading-relaxed font-medium text-muted-foreground sm:text-xl md:mt-10 dark:text-neutral-400"
          style={{ animationDelay: "160ms" }}
        >
          People across India, showing up for their communities.
        </p>

        <div
          className="hero-rise mt-10 flex w-full max-w-xs flex-col items-stretch gap-3 sm:max-w-none sm:flex-row sm:justify-center md:mt-12"
          style={{ animationDelay: "240ms" }}
        >
          <Link href="/events" className={ctaPrimary}>
            Browse events
          </Link>
          <Link href="/signup" className={ctaSecondary}>
            Sign up
          </Link>
        </div>

        <Link
          href="/org-signup"
          className="hero-rise mt-8 text-sm font-semibold text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
          style={{ animationDelay: "320ms" }}
        >
          New organisation? Apply here
        </Link>
      </div>
    </section>
  )
}
