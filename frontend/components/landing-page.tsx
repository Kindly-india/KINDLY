"use client"

import { MarketingHeader } from "@/components/marketing/header"
import { HeroSection } from "@/components/hero-section"
import { AboutSection } from "@/components/about-section"
import { ImpactSection } from "@/components/impact-section"
import { HowItWorksSection } from "@/components/how-it-works-section"
import { TestimonialsSection } from "@/components/testimonials-section"
import { EventsSection } from "@/components/events-section"
import { ContactSection } from "@/components/contact-section"
import type { ImpactStats } from "@/lib/impact-stats"

export function LandingPage({ stats }: { stats: ImpactStats }) {
  return (
    <main className="min-h-screen bg-background dark:bg-black">
      <MarketingHeader />
      <HeroSection />
      <ImpactSection stats={stats} />
      <AboutSection />
      <HowItWorksSection />
      <EventsSection />
      <TestimonialsSection />
      <ContactSection />
    </main>
  )
}
