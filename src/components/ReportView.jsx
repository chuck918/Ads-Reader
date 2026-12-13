import { CircleAlert, CircleCheck, Lightbulb, Target } from 'lucide-react'
import { Badge, Change } from './ui'
import {
  describeChange,
  formatCurrency,
  formatDecimal,
  formatNumber,
  formatPercent,
  formatRatio,
  formatRoas,
} from '../utils/format'

// [key, label, kind]; the same rows as the PDF report's "Key results" table.
const KPI_ROWS = [
  ['spend', 'Amount spent', 'money'],
  ['impressions', 'Impressions', 'int'],
  ['reach', 'Reach', 'int'],
  ['clicks', 'Clicks', 'int'],
  ['ctr', 'Click-through rate', 'pct'],
  ['cpc', 'Cost per click', 'money'],
  ['cpm', 'Cost per 1,000 impressions', 'money'],
  ['conversions', 'Conversions', 'num'],
  ['cpa', 'Cost per conversion', 'money'],
  ['conversion_value', 'Conversion value', 'money'],
  ['roas', 'Return on ad spend', 'roas'],
]
// The four numbers shown large at the top.
const HEADLINE_KEYS = ['spend', 'conversions', 'cpa', 'roas']

function formatter(kind, currency) {
  const fn = {
    money: (v) => formatCurrency(v, currency),
    int: formatNumber,
    num: formatDecimal,
    pct: formatPercent,
  }[kind]
  return kind === 'roas' ? formatRoas : (value) => formatRatio(value, fn)
}

const PRIORITY_TONES = { high: 'red', medium: 'amber', low: 'gray' }

// summary: the report's frozen numbers; narrative: the reviewed write-up.
// brandColor, when given, marks the top edge like the PDF report's header band.
export default function ReportView({ summary, narrative, brandColor }) {
  const currency = summary.client?.currency ?? 'USD'
  const money = (v) => formatCurrency(v, currency)
  const rows = KPI_ROWS.filter(([key]) => summary.totals[key] != null || summary.previous?.[key] != null)
  const headline = HEADLINE_KEYS.map((key) => KPI_ROWS.find(([k]) => k === key)).filter(
    ([key]) => summary.totals[key] != null,
  )

  return (
    <article className="bg-surface rounded-xl shadow-card overflow-hidden">
      {brandColor && <div className="h-1" style={{ backgroundColor: brandColor }} aria-hidden="true" />}
      <div className="p-6 md:p-9 space-y-10">
        <header>
          <p className="text-[13px] text-muted">
            {summary.client?.name} · {summary.period_label}
          </p>
          <h2 className="mt-2 text-2xl md:text-[28px] font-semibold tracking-tight text-ink leading-tight text-balance">
            {narrative.headline}
          </h2>
          <p className="mt-4 text-[15px] leading-relaxed text-ink/90 whitespace-pre-line max-w-3xl">{narrative.executive_summary}</p>
        </header>

        {headline.length > 0 && (
          <dl className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-line rounded-lg overflow-hidden ring-1 ring-line">
            {headline.map(([key, label, kind]) => (
              <div key={key} className="bg-surface p-4">
                <dt className="text-[13px] text-muted">{label}</dt>
                <dd className="mt-1 text-xl font-semibold tabular-nums text-ink">{formatter(kind, currency)(summary.totals[key])}</dd>
                <dd className="mt-1 text-xs flex items-center gap-1 text-muted">
                  <Change change={describeChange(key, summary.changes?.[key])} />
                  <span>vs {summary.previous_period_label}</span>
                </dd>
              </div>
            ))}
          </dl>
        )}

        <Section title="Key results">
          <SimpleTable
            columns={['Metric', summary.period_label, summary.previous_period_label, 'Change']}
            rows={rows.map(([key, label, kind]) => {
              const format = formatter(kind, currency)
              return [
                label,
                format(summary.totals[key]),
                <span key="p" className="text-muted">{format(summary.previous?.[key])}</span>,
                <Change key="c" change={describeChange(key, summary.changes?.[key])} />,
              ]
            })}
          />
          {summary.reach_note && <p className="mt-2 text-xs text-muted">{summary.reach_note}</p>}
          {summary.budget && <BudgetLine budget={summary.budget} money={money} />}
        </Section>

        {summary.platforms?.length > 0 && (
          <Section title="Results by platform">
            <SimpleTable
              columns={['Platform', 'Spend', 'Clicks', 'CTR', 'Conversions', 'Cost per conversion', 'Spend change']}
              rows={summary.platforms.map((p) => [
                p.label,
                money(p.kpis.spend),
                formatNumber(p.kpis.clicks),
                formatRatio(p.kpis.ctr, formatPercent),
                formatDecimal(p.kpis.conversions),
                formatRatio(p.kpis.cpa, money),
                <Change key="c" change={describeChange('spend', p.changes?.spend)} />,
              ])}
            />
          </Section>
        )}

        {summary.campaigns?.length > 0 && (
          <Section title="Top campaigns by spend">
            <SimpleTable
              textColumns={2}
              columns={['Campaign', 'Platform', 'Spend', 'Clicks', 'Conversions', 'Cost per conversion']}
              rows={summary.campaigns.map((c) => [
                <span key="n" className="block max-w-[320px] truncate" title={c.name || c.campaign_id}>{c.name || c.campaign_id}</span>,
                <span key="p" className="text-muted">{c.platform_label}</span>,
                money(c.kpis.spend),
                formatNumber(c.kpis.clicks),
                formatDecimal(c.kpis.conversions),
                formatRatio(c.kpis.cpa, money),
              ])}
            />
          </Section>
        )}

        {(narrative.highlights?.length > 0 || narrative.concerns?.length > 0) && (
          <div className="grid md:grid-cols-2 gap-4">
            <BulletList title="What went well" items={narrative.highlights} icon={CircleCheck} tone="text-positive" />
            <BulletList title="What needs attention" items={narrative.concerns} icon={CircleAlert} tone="text-warning" />
          </div>
        )}

        {narrative.recommendations?.length > 0 && (
          <Section title="Our recommendations" icon={Lightbulb}>
            <ol className="divide-y divide-line border-y border-line">
              {narrative.recommendations.map((rec, i) => (
                <li key={i} className="py-4 flex gap-4">
                  <span className="h-6 w-6 shrink-0 rounded-full bg-accent-soft text-accent-ink text-xs font-semibold flex items-center justify-center tabular-nums">
                    {i + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2 font-medium text-ink">
                      {rec.title}
                      <Badge tone={PRIORITY_TONES[rec.priority]}>{rec.priority} priority</Badge>
                    </p>
                    <p className="text-sm text-muted mt-1 leading-relaxed">{rec.detail}</p>
                  </div>
                </li>
              ))}
            </ol>
          </Section>
        )}

        {narrative.next_month_focus && (
          <section className="rounded-lg bg-accent-soft/60 p-5 flex gap-3">
            <Target size={18} className="text-accent shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <h3 className="text-sm font-semibold text-ink">Focus for next month</h3>
              <p className="mt-1 text-sm leading-relaxed text-ink/90">{narrative.next_month_focus}</p>
            </div>
          </section>
        )}
      </div>
    </article>
  )
}

function Section({ title, icon: Icon, children }) {
  return (
    <section>
      <h3 className="flex items-center gap-2 text-base font-semibold text-ink mb-3">
        {Icon && <Icon size={17} className="text-muted" aria-hidden="true" />}
        {title}
      </h3>
      {children}
    </section>
  )
}

function BudgetLine({ budget, money }) {
  const pct = budget.pacing_pct
  return (
    <div className="mt-4 max-w-md">
      <div className="flex justify-between text-[13px]">
        <span className="text-muted">Monthly budget used</span>
        <span className="text-ink tabular-nums">
          {formatRatio(pct, formatPercent)} of {money(budget.monthly_budget)}
        </span>
      </div>
      {pct != null && (
        <div className="mt-1.5 h-1.5 rounded-full bg-subtle overflow-hidden">
          <div className={`h-full rounded-full ${pct > 105 ? 'bg-warning' : 'bg-accent'}`} style={{ width: `${Math.min(pct, 100)}%` }} />
        </div>
      )}
    </div>
  )
}

function BulletList({ title, items, icon: Icon, tone }) {
  if (!items?.length) return <div />
  return (
    <section className="rounded-lg border border-line p-5">
      <h3 className="flex items-center gap-2 text-sm font-semibold text-ink">
        <Icon size={16} className={tone} aria-hidden="true" />
        {title}
      </h3>
      <ul className="mt-3 space-y-2 text-sm leading-relaxed text-ink/90">
        {items.map((item, i) => (
          <li key={i} className="flex gap-2.5">
            <span className="mt-2 h-1 w-1 rounded-full bg-faint shrink-0" aria-hidden="true" />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}

function SimpleTable({ columns, rows, textColumns = 1 }) {
  const align = (i) => (i < textColumns ? 'text-left' : 'text-right tabular-nums')
  return (
    <div className="overflow-x-auto -mx-1">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-line">
            {columns.map((column, i) => (
              <th key={`${column}-${i}`} className={`px-1 py-2 pr-4 text-xs font-medium text-muted whitespace-nowrap ${align(i)}`}>
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((cells, r) => (
            <tr key={r} className="border-b border-line last:border-0">
              {cells.map((cell, i) => (
                <td key={i} className={`px-1 py-2.5 pr-4 text-ink ${align(i)} ${i === 0 ? 'whitespace-nowrap' : ''}`}>
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
