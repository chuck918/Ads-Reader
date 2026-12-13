import { useMemo, useState } from 'react'

// Sorts rows by a column; clicking the same column again flips the direction.
// get(row, key) reads the value to sort by. Empty values (null) always go last.
export default function useSort(rows, initial, get = (row, key) => row[key]) {
  const [sort, setSort] = useState(initial)

  const sorted = useMemo(() => {
    if (!sort) return rows
    const dir = sort.dir === 'asc' ? 1 : -1
    return [...rows].sort((a, b) => {
      const x = get(a, sort.key)
      const y = get(b, sort.key)
      if (x == null && y == null) return 0
      if (x == null) return 1
      if (y == null) return -1
      return (typeof x === 'string' ? x.localeCompare(y) : x - y) * dir
    })
    // get is expected to be stable for a given table.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, sort])

  const onSort = (key) =>
    setSort((prev) => (prev?.key === key ? { key, dir: prev.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: key === 'date' || key === 'name' ? 'asc' : 'desc' }))

  return { sorted, sort, onSort }
}
