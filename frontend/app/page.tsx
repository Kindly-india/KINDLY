import { LandingPage } from "@/components/landing-page"
import { getImpactStats } from "@/lib/impact-stats"

export default async function Home() {
  const stats = await getImpactStats()
  return <LandingPage stats={stats} />
}
