import Chart from 'react-apexcharts'
import { formatNumber } from '../utils/format'

// series: [{ name, data, color }]; categories: x-axis labels.
export default function ApexChart({
  type = 'line',
  series = [],
  categories = [],
  height = '100%',
  valueFormatter = formatNumber,
  options = {},
}) {
  const merged = {
    ...options,
    chart: {
      toolbar: { show: false },
      zoom: { enabled: false },
      fontFamily: 'inherit',
      animations: { enabled: false },
      ...options.chart,
      type,
    },
    colors: series.map((s) => s.color).filter(Boolean),
    dataLabels: { enabled: false },
    stroke: { curve: 'smooth', width: type === 'bar' ? 0 : 2 },
    fill: type === 'area' ? { type: 'gradient', gradient: { opacityFrom: 0.35, opacityTo: 0.05 } } : {},
    plotOptions: { bar: { borderRadius: 4, borderRadiusApplication: 'end', columnWidth: '70%' } },
    markers: { size: 0, hover: { size: 5 } },
    grid: { borderColor: '#eef0f3', strokeDashArray: 3 },
    legend: { show: series.length > 1, position: 'top', horizontalAlign: 'left' },
    xaxis: {
      type: 'category',
      categories,
      tickPlacement: 'on',
      labels: { rotate: -45, hideOverlappingLabels: true, style: { colors: '#6b7280' } },
      ...options.xaxis,
    },
    yaxis: {
      labels: { formatter: valueFormatter, style: { colors: '#6b7280' } },
      ...options.yaxis,
    },
    tooltip: { shared: true, intersect: false, y: { formatter: valueFormatter }, ...options.tooltip },
  }

  return (
    <Chart
      options={merged}
      series={series.map(({ name, data }) => ({ name, data }))}
      type={type}
      height={height}
      width="100%"
    />
  )
}
