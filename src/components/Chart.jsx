import ReactApexChart from 'react-apexcharts'
import { useTheme } from '../contexts/ThemeContext'
import { chartTheme } from '../utils/chartColors'
import { formatNumber } from '../utils/format'

// react-apexcharts is CommonJS. Vite 8 hands its whole exports object to a default import,
// so the component can arrive one level down, on .default.
const Chart = ReactApexChart.default ?? ReactApexChart

// series: [{ name, data, color }]; categories: x-axis labels.
// colors: one color per bar instead of per series (for a single-series bar chart).
// Series without a color use the theme's accent.
export default function ApexChart({
  type = 'line',
  series = [],
  categories = [],
  height = '100%',
  valueFormatter = formatNumber,
  colors,
  horizontal = false,
  options = {},
}) {
  const { theme } = useTheme()
  const palette = chartTheme(theme)

  const merged = {
    ...options,
    chart: {
      toolbar: { show: false },
      zoom: { enabled: false },
      fontFamily: 'inherit',
      foreColor: palette.label,
      background: 'transparent',
      animations: { enabled: false },
      parentHeightOffset: 0,
      ...options.chart,
      type,
    },
    theme: { mode: theme },
    colors: colors ?? series.map((s) => s.color ?? palette.accent),
    dataLabels: { enabled: false },
    stroke: { curve: 'monotoneCubic', width: type === 'bar' ? 0 : 2, lineCap: 'round' },
    fill:
      type === 'area'
        ? { type: 'gradient', gradient: { shadeIntensity: 0, opacityFrom: 0.22, opacityTo: 0.02, stops: [0, 100] } }
        : { opacity: 1 },
    plotOptions: {
      bar: {
        horizontal,
        borderRadius: 4,
        borderRadiusApplication: 'end',
        columnWidth: '62%',
        barHeight: '60%',
        distributed: Boolean(colors),
      },
    },
    markers: { size: 0, strokeWidth: 2, strokeColors: palette.accent, hover: { size: 4 } },
    grid: {
      borderColor: palette.grid,
      strokeDashArray: 0,
      padding: { left: 4, right: 8 },
      xaxis: { lines: { show: horizontal } },
      yaxis: { lines: { show: !horizontal } },
    },
    legend: {
      show: series.length > 1 && !colors,
      position: 'top',
      horizontalAlign: 'left',
      fontWeight: 500,
      markers: { size: 5, shape: 'circle' },
      itemMargin: { horizontal: 10 },
    },
    xaxis: {
      type: 'category',
      categories,
      tickPlacement: 'on',
      axisBorder: { show: false },
      axisTicks: { show: false },
      crosshairs: { stroke: { color: palette.axis, dashArray: 3 } },
      tooltip: { enabled: false },
      ...options.xaxis,
      labels: {
        rotate: 0,
        hideOverlappingLabels: true,
        trim: true,
        style: { colors: palette.axis, fontSize: '11px' },
        ...(horizontal && { formatter: valueFormatter }),
        ...options.xaxis?.labels,
      },
    },
    yaxis: {
      tickAmount: 4,
      ...options.yaxis,
      labels: {
        style: { colors: palette.axis, fontSize: '11px' },
        ...(!horizontal && { formatter: valueFormatter }),
        maxWidth: horizontal ? 200 : 80,
        ...options.yaxis?.labels,
      },
    },
    tooltip: {
      theme,
      shared: !colors,
      intersect: false,
      y: { formatter: valueFormatter },
      ...options.tooltip,
    },
    states: { hover: { filter: { type: 'darken', value: 0.9 } }, active: { filter: { type: 'none' } } },
  }

  return (
    <Chart
      // Re-mount when the theme changes; ApexCharts doesn't fully restyle on prop updates.
      key={theme}
      options={merged}
      series={series.map(({ name, data }) => ({ name, data }))}
      type={type}
      height={height}
      width="100%"
    />
  )
}

// A tiny line with no axes, for metric cards.
export function Sparkline({ data, color }) {
  const { theme } = useTheme()
  if (!data?.length) return null
  return (
    <Chart
      key={theme}
      type="area"
      height={40}
      width="100%"
      series={[{ name: 'value', data }]}
      options={{
        chart: { sparkline: { enabled: true }, animations: { enabled: false }, background: 'transparent' },
        colors: [color ?? chartTheme(theme).accent],
        stroke: { curve: 'monotoneCubic', width: 1.5 },
        fill: { type: 'gradient', gradient: { shadeIntensity: 0, opacityFrom: 0.18, opacityTo: 0, stops: [0, 100] } },
        tooltip: { enabled: false },
      }}
    />
  )
}
