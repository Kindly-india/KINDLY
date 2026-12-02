"use client"

import { useEffect, useRef, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Menu, X } from "lucide-react"
import { NAV_LINKS } from "@/lib/marketing-content"
import { cn } from "@/lib/utils"
import { Container, ctaPrimary } from "./primitives"

function isActive(pathname: string, href: string) {
  if (href === "/events") return pathname === "/events" || pathname.startsWith("/events/")
  return pathname === href
}

/** Fixed site header for the public marketing pages (the app's own nav is hidden on these routes). */
export function MarketingHeader() {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const headerRef = useRef<HTMLElement>(null)
  const menuButtonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  // Close when the route changes, without an effect that sets state synchronously.
  const [openOn, setOpenOn] = useState(pathname)
  if (openOn !== pathname) {
    setOpenOn(pathname)
    if (open) setOpen(false)
  }

  useEffect(() => {
    if (!open) return
    const header = headerRef.current
    const previouslyFocused = document.activeElement as HTMLElement | null
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"

    const focusable = () =>
      Array.from(
        header?.querySelectorAll<HTMLElement>('a[href], button:not([disabled])') ?? [],
      ).filter((el) => el.getClientRects().length > 0)

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault()
        setOpen(false)
        menuButtonRef.current?.focus()
        return
      }
      if (event.key !== "Tab") return
      const items = focusable()
      if (items.length === 0) return
      const first = items[0]
      const last = items[items.length - 1]
      const current = document.activeElement
      if (event.shiftKey && current === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && current === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener("keydown", onKey)
    const firstLink = header?.querySelector<HTMLElement>("#mobile-nav a")
    firstLink?.focus()

    return () => {
      document.removeEventListener("keydown", onKey)
      document.body.style.overflow = previousOverflow
      if (previouslyFocused && previouslyFocused !== document.body) previouslyFocused.focus()
    }
  }, [open])

  const condensed = scrolled && !open

  return (
    <>
    {open && (
      <button
        type="button"
        aria-label="Close menu"
        className="fixed inset-0 z-40 bg-black/60 lg:hidden"
        onClick={() => setOpen(false)}
      />
    )}
    <header
      ref={headerRef}
      className={cn(
        "fixed inset-x-0 top-0 z-50 border-b transition-[background-color,border-color,box-shadow] duration-300",
        scrolled || open
          ? "border-border bg-background/90 shadow-sm backdrop-blur-xl"
          : "border-transparent bg-transparent",
      )}
    >
      <Container className={cn("flex items-center justify-between gap-4 transition-[height] duration-300", condensed ? "h-14" : "h-16")}>
        <Link href="/" aria-label="KINDLY home" className="inline-flex min-h-11 shrink-0 items-center rounded">
          <Image src="/logo.png" alt="KINDLY" width={1882} height={440} priority className={cn("w-auto transition-[height] duration-300 dark:hidden", condensed ? "h-5" : "h-6")} />
          <Image src="/logowhite.png" alt="KINDLY" width={1882} height={440} priority className={cn("hidden w-auto transition-[height] duration-300 dark:block", condensed ? "h-5" : "h-6")} />
        </Link>

        <nav aria-label="Primary" className="hidden items-center gap-1 lg:flex">
          {NAV_LINKS.map((l) => {
            const active = isActive(pathname, l.href)
            return (
              <Link
                key={l.href}
                href={l.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative inline-flex min-h-11 items-center rounded-full px-3.5 text-sm font-medium transition-colors hover:bg-muted hover:text-foreground",
                  active ? "text-foreground" : "text-muted-foreground",
                )}
              >
                {l.label}
                {active && <span aria-hidden className="absolute bottom-1.5 left-1/2 h-0.5 w-4 -translate-x-1/2 rounded-full bg-[#e85d3b]" />}
              </Link>
            )
          })}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          <Link href="/login" className="inline-flex min-h-11 items-center rounded-full px-4 text-sm font-semibold text-foreground transition-colors hover:bg-muted">Log in</Link>
          <Link href="/signup" className={cn(ctaPrimary, "px-5 text-sm")}>Get started</Link>
        </div>

        <button
          ref={menuButtonRef}
          type="button"
          id="menu-button"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          aria-controls="mobile-nav"
          onClick={() => setOpen((v) => !v)}
          className="press flex h-11 w-11 items-center justify-center rounded-full text-foreground transition-colors hover:bg-muted lg:hidden"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </Container>

      {open && (
        <div
          id="mobile-nav"
          role="dialog"
          aria-modal="true"
          aria-labelledby="menu-button"
          className="border-t border-border bg-background motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-top-2 motion-safe:duration-200 lg:hidden"
        >
          <Container className="flex flex-col gap-1 py-3">
            {NAV_LINKS.map((l) => {
              const active = isActive(pathname, l.href)
              return (
                <Link
                  key={l.href}
                  href={l.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "inline-flex min-h-11 items-center rounded-xl px-3 text-base font-medium hover:bg-muted",
                    active ? "bg-muted text-foreground" : "text-foreground",
                  )}
                >
                  {l.label}
                </Link>
              )
            })}
            <div className="mt-3 grid grid-cols-2 gap-3">
              <Link href="/login" className="inline-flex min-h-12 items-center justify-center rounded-full border border-border text-[15px] font-semibold text-foreground">Log in</Link>
              <Link href="/signup" className={ctaPrimary}>Get started</Link>
            </div>
          </Container>
        </div>
      )}
    </header>
    </>
  )
}
