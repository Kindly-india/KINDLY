"use client"

import type { ImpactStats } from "@/lib/impact-stats"
import { ScrollReveal } from "@/components/ui/scroll-reveal"

export function ImpactSection({ stats }: { stats: ImpactStats }) {
  const items = [
    { value: stats.volunteers, label: "Volunteers", suffix: "+" },
    { value: stats.organisations, label: "Organisations", suffix: "+" },
    { value: stats.hours, label: "Hours Contributed", suffix: "+" },
    ...(stats.cities != null
      ? [{ value: stats.cities, label: "Cities Reached", suffix: "" }]
      : []),
  ]

  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-[#fff5f0] to-[#fff0e6] py-16 dark:from-black dark:to-black md:py-32">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 right-0 h-[480px] w-[480px] translate-x-1/2 -translate-y-1/2 rounded-full bg-[#e85d3b]/[0.04] blur-3xl dark:bg-[#e85d3b]/[0.08]"
      />

      <div className="relative mx-auto max-w-7xl px-6 md:px-8">
        <ScrollReveal className="mb-10 text-center md:mb-20">
          <p className="mb-1 text-[12px] font-medium tracking-wide text-[#e85d3b] uppercase md:mb-2 md:text-sm">Our Impact</p>
          <h2 className="text-[28px] leading-tight font-semibold tracking-tight text-foreground dark:text-white md:text-[56px]">
            Together, we&apos;re
            <br />
            <span className="bg-gradient-to-r from-[#e85d3b] to-[#f59e0b] bg-clip-text text-transparent">
              making a difference.
            </span>
          </h2>
        </ScrollReveal>

        <ScrollReveal delay={0.15} className={`grid grid-cols-2 gap-x-4 gap-y-10 md:gap-12 ${items.length === 4 ? "md:grid-cols-4" : "md:grid-cols-3"}`}>
          {items.map((stat) => (
            <div key={stat.label} className="text-center">
              <div className="mb-1 text-3xl leading-none font-semibold tracking-tight text-foreground dark:text-white md:mb-2 md:text-[56px]">
                {stat.value.toLocaleString("en-IN")}
                {stat.suffix}
              </div>
              <p className="px-2 text-[12px] leading-tight text-muted-foreground dark:text-neutral-400 md:text-[15px]">
                {stat.label}
              </p>
            </div>
          ))}
        </ScrollReveal>

        {stats.source === "snapshot" && (
          <p className="mx-auto mt-10 max-w-md text-center text-[12px] text-muted-foreground md:text-sm">
            Snapshot from {stats.asOf}. Live totals show here when they can be loaded.
          </p>
        )}
      </div>
    </section>
  )
}
