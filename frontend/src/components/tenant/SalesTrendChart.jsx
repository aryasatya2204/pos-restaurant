import { useState } from 'react'
import { formatRupiah } from '@/utils/currency'

export const SalesTrendChart = ({ data = [] }) => {
  const [hoveredIdx, setHoveredIdx] = useState(null)

  if (!data || data.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50 text-xs text-slate-400">
        Belum ada data tren penjualan untuk ditampilkan pada periode ini.
      </div>
    )
  }

  const width = 760
  const height = 240
  const padX = 48
  const padY = 28
  const chartW = width - padX * 2
  const chartH = height - padY * 2

  const maxVal = Math.max(...data.map((d) => Number(d.gross_sales || 0)), 100000)

  const getCoords = (index, value) => {
    const x =
      data.length === 1
        ? padX + chartW / 2
        : padX + (index / (data.length - 1)) * chartW
    const y = padY + chartH - (Number(value || 0) / maxVal) * chartH
    return { x, y }
  }

  const grossPoints = data.map((d, i) => getCoords(i, d.gross_sales))
  const sharePoints = data.map((d, i) => getCoords(i, d.tenant_share))

  const isSinglePoint = data.length === 1

  const grossPath = isSinglePoint
    ? `M ${padX} ${grossPoints[0].y.toFixed(1)} L ${(padX + chartW).toFixed(1)} ${grossPoints[0].y.toFixed(1)}`
    : grossPoints
        .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
        .join(' ')

  const sharePath = isSinglePoint
    ? `M ${padX} ${sharePoints[0].y.toFixed(1)} L ${(padX + chartW).toFixed(1)} ${sharePoints[0].y.toFixed(1)}`
    : sharePoints
        .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
        .join(' ')

  const areaPath = isSinglePoint
    ? `${grossPath} L ${(padX + chartW).toFixed(1)} ${(padY + chartH).toFixed(1)} L ${padX} ${(
        padY + chartH
      ).toFixed(1)} Z`
    : `${grossPath} L ${grossPoints[grossPoints.length - 1].x.toFixed(1)} ${(
        padY + chartH
      ).toFixed(1)} L ${grossPoints[0].x.toFixed(1)} ${(padY + chartH).toFixed(1)} Z`

  return (
    <div className="relative w-full">
      {/* Legenda */}
      <div className="mb-3 flex flex-wrap items-center justify-end gap-5 text-xs font-medium">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" />
          <span className="text-slate-700">Total Penjualan Menu</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-sky-500" />
          <span className="text-slate-700">Hak Pendapatan Tenant</span>
        </div>
      </div>

      {/* Tooltip Hover */}
      {hoveredIdx !== null && data[hoveredIdx] && (
        <div className="mb-2 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-emerald-200 bg-emerald-50/80 px-4 py-2 text-xs">
          <span className="font-bold text-slate-800">{data[hoveredIdx].label}</span>
          <div className="flex items-center gap-4">
            <span className="text-emerald-800">
              Penjualan: <strong>{formatRupiah(data[hoveredIdx].gross_sales)}</strong>
            </span>
            <span className="text-sky-800">
              Hak Anda: <strong>{formatRupiah(data[hoveredIdx].tenant_share)}</strong>
            </span>
          </div>
        </div>
      )}

      {/* Kanvas SVG */}
      <div className="w-full overflow-x-auto">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full min-w-[540px] h-auto">
          <defs>
            <linearGradient id="tenantGrossGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#059669" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#059669" stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Garis Grid Horizontal */}
          {[0, 0.25, 0.5, 0.75, 1].map((step, idx) => {
            const y = padY + chartH - step * chartH
            const valLabel = Math.round((maxVal * step) / 1000)
            return (
              <g key={idx}>
                <line
                  x1={padX}
                  y1={y}
                  x2={width - padX}
                  y2={y}
                  stroke="#e2e8f0"
                  strokeDasharray="4 4"
                />
                <text
                  x={padX - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-slate-400 text-[10px] font-mono"
                >
                  {valLabel >= 1000 ? `${(valLabel / 1000).toFixed(1)}jt` : `${valLabel}rb`}
                </text>
              </g>
            )
          })}

          {/* Area & Garis Penjualan Kotor */}
          {areaPath && <path d={areaPath} fill="url(#tenantGrossGrad)" />}
          <path
            d={grossPath}
            fill="none"
            stroke="#059669"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Garis Hak Tenant */}
          <path
            d={sharePath}
            fill="none"
            stroke="#0ea5e9"
            strokeWidth="2"
            strokeDasharray="5 3"
            strokeLinecap="round"
          />

          {/* Titik Interaktif & Label Sumbu X */}
          {data.map((d, i) => {
            const gp = grossPoints[i]
            const sp = sharePoints[i]
            const isHovered = hoveredIdx === i
            return (
              <g
                key={i}
                className="cursor-pointer"
                onMouseEnter={() => setHoveredIdx(i)}
                onMouseLeave={() => setHoveredIdx(null)}
              >
                <circle cx={sp.x} cy={sp.y} r={isHovered ? 5 : 3.5} fill="#0ea5e9" />
                <circle
                  cx={gp.x}
                  cy={gp.y}
                  r={isHovered ? 6 : 4.5}
                  fill="#059669"
                  stroke="#ffffff"
                  strokeWidth="2"
                />
                <text
                  x={gp.x}
                  y={height - 6}
                  textAnchor="middle"
                  className="fill-slate-500 text-[10px]"
                >
                  {d.label}
                </text>
              </g>
            )
          })}
        </svg>
      </div>
    </div>
  )
}