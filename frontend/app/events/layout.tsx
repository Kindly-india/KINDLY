import type { ReactNode } from "react"
import { cookies } from "next/headers"
import { MarketingHeader } from "@/components/marketing/header"
import { OrgMobileNav } from "@/components/org-mobile-nav"
import { OrgTopNav } from "@/components/org-top-nav"
import { TopNav } from "@/components/top-nav"
import { VolunteerMobileNav } from "@/components/volunteer-mobile-nav"

/**
 * Public event pages share the marketing header. A signed-in visit (kindly_role
 * cookie, same signal proxy.ts uses) keeps that role's app nav instead.
 */
export default async function EventsLayout({ children }: { children: ReactNode }) {
  const jar = await cookies()
  const role = jar.get("kindly_role")?.value

  if (role === "org") {
    return (
      <>
        <OrgTopNav />
        {children}
        <OrgMobileNav />
      </>
    )
  }

  if (role === "volunteer") {
    return (
      <>
        <TopNav />
        {children}
        <VolunteerMobileNav />
      </>
    )
  }

  return (
    <>
      <MarketingHeader />
      <div className="pt-16">{children}</div>
    </>
  )
}
