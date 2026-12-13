// Accepts 'Facebook', { value, label }, or { id, name } and returns { value, label, disabled }.
export function normalizeOption(option) {
  if (option == null) return null
  if (typeof option !== 'object') return { value: option, label: String(option), disabled: false }
  const value = option.value ?? option.id ?? option.name
  return {
    value,
    label: String(option.label ?? option.name ?? value ?? ''),
    disabled: Boolean(option.disabled),
  }
}
