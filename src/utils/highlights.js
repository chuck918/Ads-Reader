// Plain-language observations from a period's numbers, for the dashboard's
// "What stands out" panel. Each one is checkable against the tables on screen.
import { ratio, topDays } from './insights'
import { formatCurrency, formatDateKey, formatDecimal, formatPercent } from './format'

const MIN_CONVERSIONS = 5

// insights: the backend's metrics response. Returns [{ tone: 'good' | 'bad' | 'info', text }].
export function buildHighlights(insights, currency) {
  const money = (v) => formatCurrency(v, currency)
  const { totals, changes, platforms, campaigns, daily } = insights
  const out = []

  // Cost per result moved a lot.
  if (changes.cpa != null && Math.abs(changes.cpa) >= 15 && totals.conversions >= MIN_CONVERSIONS) {
    const better = changes.cpa < 0
    out.push({
      tone: better ? 'good' : 'bad',
      text: `Cost per conversion ${better ? 'fell' : 'rose'} ${Math.abs(Math.round(changes.cpa))}% to ${money(totals.cpa)} compared with the previous period.`,
    })
  } else if (changes.conversions != null && Math.abs(changes.conversions) >= 15) {
    const up = changes.conversions > 0
    out.push({
      tone: up ? 'good' : 'bad',
      text: `Conversions ${up ? 'rose' : 'fell'} ${Math.abs(Math.round(changes.conversions))}% to ${formatDecimal(totals.conversions)}.`,
    })
  }

  // One platform converts much more cheaply than another.
  const converting = platforms.filter((p) => p.kpis.conversions >= MIN_CONVERSIONS && p.kpis.cpa)
  if (converting.length >= 2) {
    const sorted = [...converting].sort((a, b) => a.kpis.cpa - b.kpis.cpa)
    const best = sorted[0]
    const worst = sorted[sorted.length - 1]
    if (best.kpis.cpa <= worst.kpis.cpa * 0.7) {
      out.push({
        tone: 'info',
        text: `${best.label} converts at ${money(best.kpis.cpa)} each, against ${money(worst.kpis.cpa)} on ${worst.label}.`,
      })
    }
  }

  // Campaigns spending without results.
  const wasted = campaigns.filter((c) => c.kpis.conversions === 0 && c.kpis.spend >= totals.spend * 0.05)
  if (totals.conversions > 0 && wasted.length) {
    const spent = wasted.reduce((sum, c) => sum + c.kpis.spend, 0)
    out.push({
      tone: 'bad',
      text: `${wasted.length === 1 ? `“${wasted[0].name}” spent` : `${wasted.length} campaigns spent`} ${money(spent)} with no conversions.`,
    })
  }

  // The most efficient campaign worth scaling.
  const efficient = campaigns
    .filter((c) => c.kpis.conversions >= MIN_CONVERSIONS && c.kpis.cpa && totals.cpa && c.kpis.cpa <= totals.cpa * 0.7)
    .sort((a, b) => a.kpis.cpa - b.kpis.cpa)[0]
  if (efficient) {
    out.push({
      tone: 'good',
      text: `“${efficient.name}” converts at ${money(efficient.kpis.cpa)}, well below the ${money(totals.cpa)} average.`,
    })
  }

  // Click-through rate change.
  if (changes.ctr != null && Math.abs(changes.ctr) >= 15 && totals.impressions >= 1000) {
    const up = changes.ctr > 0
    out.push({
      tone: up ? 'good' : 'bad',
      text: `Click-through rate ${up ? 'improved' : 'dropped'} to ${formatPercent(totals.ctr)} (${up ? '+' : ''}${Math.round(changes.ctr)}%).`,
    })
  }

  // Best day.
  const [best] = topDays(daily, 'conversions', 1)
  if (best && best.conversions > 0 && daily.length >= 7) {
    out.push({
      tone: 'info',
      text: `Best day was ${formatDateKey(best.date, true)} with ${formatDecimal(best.conversions)} conversions at ${money(ratio(best.spend, best.conversions))} each.`,
    })
  }

  return out.slice(0, 5)
}
