import { AuthCard } from "@/components/auth-card"
import { MarketingHeader } from "@/components/marketing/header"
import { Card } from "@/components/ui/card"

/** Shared sign-in / sign-up screen. Role routing lives in AuthCard. */
export function AuthPage() {
  return (
    <div className="-mb-20 flex min-h-screen flex-col bg-background dark:bg-black md:mb-0">
      <MarketingHeader />
      <div className="relative flex flex-1 flex-col items-center justify-center px-4 py-24">
        <div
          aria-hidden
          className="pointer-events-none absolute top-0 left-1/2 h-[380px] w-[700px] max-w-[200vw] -translate-x-1/2 bg-gradient-to-b from-white/70 to-transparent blur-3xl dark:from-white/25"
        />
        <Card className="relative w-full max-w-lg p-6 shadow-sm md:max-w-xl md:rounded-3xl md:p-10 md:shadow-xl">
          <AuthCard />
        </Card>
      </div>
    </div>
  )
}
