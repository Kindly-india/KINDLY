import Link from "next/link"
import Image from "next/image"
import { ctaPrimary, ctaSecondary } from "@/components/marketing/primitives"

export function HeroSection() {
  return (
    <section
      id="hero"
      className="relative flex min-h-[100svh] flex-col items-center justify-center overflow-x-hidden bg-background px-6 pb-40 pt-24 dark:bg-black max-sm:justify-start sm:pb-28 sm:pt-28 md:px-8 md:pb-36 md:pt-32"
    >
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

        {/* On a phone the actions sit in the thumb zone. From sm up they stay in the flow. */}
        <div
          className="hero-rise mt-12 flex w-full flex-col items-center gap-4 sm:mt-16 max-sm:fixed max-sm:inset-x-0 max-sm:bottom-0 max-sm:z-30 max-sm:mt-0 max-sm:border-t max-sm:border-border max-sm:bg-background/90 max-sm:px-4 max-sm:pt-3 max-sm:pb-[max(0.75rem,env(safe-area-inset-bottom))] max-sm:backdrop-blur-xl dark:max-sm:bg-black/80"
          style={{ animationDelay: "180ms" }}
        >
          <div className="flex w-full max-w-xs flex-col items-stretch gap-3 sm:max-w-none sm:flex-row sm:justify-center">
            <Link href="/events" className={ctaPrimary}>
              Browse events
            </Link>
            <Link href="/signup" className={ctaSecondary}>
              Sign up
            </Link>
          </div>
          <Link
            href="/org-signup"
            className="inline-flex min-h-11 items-center text-sm font-semibold text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
          >
            New organisation? Apply here
          </Link>
        </div>
      </div>
    </section>
  )
}
