import { useState } from 'react'
import { ArrowDown, ArrowUp, Plus, Save, Trash2 } from 'lucide-react'
import { Button, Card, Field, inputClass, Select, textareaClass } from './ui'

const PRIORITIES = ['high', 'medium', 'low']

const toLines = (items) => (items ?? []).join('\n')
const fromLines = (text) =>
  text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)

// Edits the report's write-up. Lists are edited one item per line.
export default function NarrativeEditor({ initial, saving, onSave, onCancel }) {
  const [form, setForm] = useState(() => ({
    headline: initial.headline ?? '',
    executive_summary: initial.executive_summary ?? '',
    highlights: toLines(initial.highlights),
    concerns: toLines(initial.concerns),
    recommendations: (initial.recommendations ?? []).map((r) => ({ ...r })),
    next_month_focus: initial.next_month_focus ?? '',
  }))

  const set = (field) => (event) => setForm((prev) => ({ ...prev, [field]: event.target.value }))
  const setRec = (index, field, value) =>
    setForm((prev) => ({
      ...prev,
      recommendations: prev.recommendations.map((r, i) => (i === index ? { ...r, [field]: value } : r)),
    }))
  const addRec = () =>
    setForm((prev) => ({ ...prev, recommendations: [...prev.recommendations, { title: '', detail: '', priority: 'medium' }] }))
  const removeRec = (index) =>
    setForm((prev) => ({ ...prev, recommendations: prev.recommendations.filter((_, i) => i !== index) }))
  const moveRec = (index, delta) =>
    setForm((prev) => {
      const recs = [...prev.recommendations]
      const target = index + delta
      if (target < 0 || target >= recs.length) return prev
      ;[recs[index], recs[target]] = [recs[target], recs[index]]
      return { ...prev, recommendations: recs }
    })

  const handleSubmit = (event) => {
    event.preventDefault()
    onSave({
      headline: form.headline.trim(),
      executive_summary: form.executive_summary.trim(),
      highlights: fromLines(form.highlights),
      concerns: fromLines(form.concerns),
      recommendations: form.recommendations
        .map((r) => ({ title: r.title.trim(), detail: r.detail.trim(), priority: r.priority }))
        .filter((r) => r.title),
      next_month_focus: form.next_month_focus.trim(),
    })
  }

  return (
    <Card title="Edit the write-up" description="The numbers stay as they are. Only the words change.">
      <form onSubmit={handleSubmit} className="space-y-5">
        <Field label="Headline" htmlFor="n-headline">
          <input id="n-headline" required value={form.headline} onChange={set('headline')} className={inputClass} />
        </Field>
        <Field label="Summary" htmlFor="n-summary">
          <textarea id="n-summary" required rows={5} value={form.executive_summary} onChange={set('executive_summary')} className={textareaClass} />
        </Field>
        <div className="grid md:grid-cols-2 gap-4">
          <Field label="What went well" htmlFor="n-highlights" hint="One point per line">
            <textarea id="n-highlights" rows={5} value={form.highlights} onChange={set('highlights')} className={textareaClass} />
          </Field>
          <Field label="What needs attention" htmlFor="n-concerns" hint="One point per line">
            <textarea id="n-concerns" rows={5} value={form.concerns} onChange={set('concerns')} className={textareaClass} />
          </Field>
        </div>

        <fieldset>
          <legend className="block text-[13px] font-medium text-ink mb-2">Recommendations</legend>
          <div className="space-y-3">
            {form.recommendations.map((rec, i) => (
              <div key={i} className="rounded-lg border border-line bg-subtle/40 p-3 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold text-muted tabular-nums w-5">{i + 1}.</span>
                  <input
                    aria-label={`Recommendation ${i + 1} title`}
                    placeholder="Title"
                    value={rec.title}
                    onChange={(e) => setRec(i, 'title', e.target.value)}
                    className={`${inputClass} flex-1 min-w-[200px]`}
                  />
                  <Select
                    aria-label={`Recommendation ${i + 1} priority`}
                    value={rec.priority}
                    onChange={(e) => setRec(i, 'priority', e.target.value)}
                    className="w-auto"
                  >
                    {PRIORITIES.map((p) => (
                      <option key={p} value={p}>{p[0].toUpperCase() + p.slice(1)} priority</option>
                    ))}
                  </Select>
                  <div className="flex">
                    <Button variant="ghost" size="icon" icon={ArrowUp} aria-label="Move up" title="Move up" onClick={() => moveRec(i, -1)} disabled={i === 0} />
                    <Button
                      variant="ghost"
                      size="icon"
                      icon={ArrowDown}
                      aria-label="Move down"
                      title="Move down"
                      onClick={() => moveRec(i, 1)}
                      disabled={i === form.recommendations.length - 1}
                    />
                    <Button variant="ghost" size="icon" icon={Trash2} aria-label="Remove" title="Remove" className="hover:text-negative" onClick={() => removeRec(i)} />
                  </div>
                </div>
                <textarea
                  aria-label={`Recommendation ${i + 1} detail`}
                  placeholder="What to do and why"
                  rows={2}
                  value={rec.detail}
                  onChange={(e) => setRec(i, 'detail', e.target.value)}
                  className={textareaClass}
                />
              </div>
            ))}
          </div>
          <Button variant="secondary" size="sm" icon={Plus} className="mt-3" onClick={addRec}>
            Add recommendation
          </Button>
        </fieldset>

        <Field label="Focus for next month" htmlFor="n-focus">
          <textarea id="n-focus" rows={2} value={form.next_month_focus} onChange={set('next_month_focus')} className={textareaClass} />
        </Field>

        <div className="flex gap-2 pt-4 border-t border-line">
          <Button type="submit" icon={Save} busy={saving}>{saving ? 'Saving...' : 'Save changes'}</Button>
          <Button variant="secondary" onClick={onCancel} disabled={saving}>Cancel</Button>
        </div>
      </form>
    </Card>
  )
}
