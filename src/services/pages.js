import api from './api'
import {
  aggregateByDate,
  buildTotals,
  findMetricSeries,
  findTotals,
  INSTAGRAM_METRICS,
  METRICS,
} from '../utils/insights'

// [{ id, name, hasInstagram }]. hasInstagram is null when the backend doesn't say.
export async function getPages() {
  const { data } = await api.get('/api/pages')
  return (Array.isArray(data) ? data : []).map((page) => ({
    id: page.id,
    name: page.page_name ?? page.facebook_username ?? page.name ?? `Page ${page.id}`,
    hasInstagram: 'instagram_id' in page ? page.instagram_id != null : null,
  }))
}

const PLATFORMS = {
  facebook: {
    path: (id) => `/api/pages/${encodeURIComponent(id)}/facebook/insights`,
    params: {},
    metrics: METRICS,
  },
  instagram: {
    path: (id) => `/api/pages/${encodeURIComponent(id)}/instagram/insights`,
    params: { metrics: Object.values(INSTAGRAM_METRICS).join(','), period: 'day' },
    metrics: INSTAGRAM_METRICS,
  },
}

// Returns { totals, rows, available }: totals and daily rows use the dashboard's
// field names; `available` lists the fields this platform reports.
export async function getPageInsights(pageId, platform, since, until) {
  const config = PLATFORMS[platform] ?? PLATFORMS.facebook
  const { data } = await api.get(config.path(pageId), {
    params: { ...config.params, since, until },
  })

  const rows = aggregateByDate(findMetricSeries(data), config.metrics)
  return {
    rows,
    totals: buildTotals(findTotals(data), rows, config.metrics),
    available: Object.keys(config.metrics),
  }
}
