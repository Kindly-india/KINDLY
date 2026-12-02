import Link from "next/link"
import Image from "next/image"
import { ctaPrimary, ctaSecondary } from "@/components/marketing/primitives"

export function HeroSection() {
  return (
    <section id="hero" className="relative flex min-h-screen flex-col items-center justify-center overflow-x-hidden overflow-y-hidden bg-background px-4 py-24 dark:bg-black md:bg-gradient-to-b md:from-orange-50 md:via-white md:to-green-50 md:px-6 dark:md:from-black dark:md:via-black dark:md:to-black">
      {/* Ambient glow — white fade-to-transparent. Kept in the same stacking
          context as the content below (the content is `relative`) so the glow
          doesn't wash the heading out, and not given a negative z-index,
          which would hide it behind this section's opaque background. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-1/2 h-[380px] w-[700px] max-w-[200vw] -translate-x-1/2 bg-gradient-to-b from-white/70 to-transparent blur-3xl dark:from-white/25"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-0 bottom-0 h-[320px] w-[420px] rounded-full bg-[#e85d3b]/10 blur-3xl dark:bg-[#e85d3b]/20"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-24 left-0 h-[280px] w-[360px] rounded-full bg-[#0066cc]/10 blur-3xl dark:bg-[#0066cc]/15"
      />

      <div className="relative flex max-w-3xl flex-col items-center text-center">
        <div className="mb-6 md:mb-8">
          <Image src="/logoblack.png" alt="Kindly" width={80} height={80} className="h-16 w-16 dark:invert md:h-20 md:w-20" priority />
        </div>

        <h1 className="text-[34px] font-bold leading-[1.1] tracking-tight text-foreground dark:text-white md:text-6xl">
          Volunteer with people,{" "}
          <span className="text-[#e85d3b]">not just for causes.</span>
        </h1>

        <p className="mt-4 max-w-xl text-base font-medium text-muted-foreground dark:text-neutral-400 md:mt-6 md:text-xl">
          Find events near you. Show up. Make friends. Make a difference.
        </p>

        <div className="mt-8 flex w-full flex-col items-stretch justify-center gap-3 sm:w-auto sm:flex-row sm:items-center">
          <Link href="/events" className={ctaPrimary}>
            Browse events
          </Link>
          <Link href="/signup" className={ctaSecondary}>
            Sign up
          </Link>
          <Link href="/login" className={ctaSecondary}>
            Log in
          </Link>
        </div>

        <Link href="/org-signup" className="mt-5 text-sm font-semibold text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline">
          New organisation? Apply here
        </Link>
      </div>
    </section>
  )
}
