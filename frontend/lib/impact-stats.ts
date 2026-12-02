import { STATS } from "@/lib/marketing-content"

export type ImpactStats = {
  volunteers: number
  organisations: number
  hours: number
  /** Null when the live RPC didn't return a city count (the dated snapshot has none). */
  cities: number | null
  source: "live" | "snapshot"
  asOf?: string
}

/** Dated marketing snapshot. Used only when the live RPC can't be reached. */
export const SNAPSHOT_IMPACT: ImpactStats = {
  volunteers: STATS.volunteers,
  organisations: STATS.organisations,
  hours: STATS.hours,
  cities: null,
  source: "snapshot",
  asOf: STATS.asOf,
}

function asCount(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value
  if (typeof value === "string" && value.trim() !== "" && Number.isFinite(Number(value))) return Number(value)
  return null
}

/** Accepts the object `get_impact_stats` returns, or a one-row array. */
export function parseImpactStats(payload: unknown): ImpactStats | null {
  const row = Array.isArray(payload) ? payload[0] : payload
  if (!row || typeof row !== "object") return null
  const record = row as Record<string, unknown>
  const volunteers = asCount(record.volunteers)
  const organisations = asCount(record.orgs ?? record.organisations)
  const hours = asCount(record.hours)
  if (volunteers == null || organisations == null || hours == null) return null
  return {
    volunteers,
    organisations,
    hours,
    cities: asCount(record.cities),
    source: "live",
  }
}

/**
 * Live totals from the public `get_impact_stats` RPC.
 * Falls back to the October 2026 snapshot when Supabase isn't configured or the call fails,
 * so the homepage never paints zeros.
 */
export async function getImpactStats(): Promise<ImpactStats> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !key) return SNAPSHOT_IMPACT

  try {
    const res = await fetch(`${url}/rest/v1/rpc/get_impact_stats`, {
      method: "POST",
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: "{}",
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(2500),
    })
    if (!res.ok) return SNAPSHOT_IMPACT
    return parseImpactStats(await res.json()) ?? SNAPSHOT_IMPACT
  } catch {
    return SNAPSHOT_IMPACT
  }
}
