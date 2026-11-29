import { useState } from 'react'
import { formatRupiah } from '@/utils/currency'

export const SalesTrendChart = ({
  data = [],
  primaryLabel = 'Total Penjualan Menu',
  secondaryLabel = 'Hak Pendapatan Tenant',
}) => {
  // { index: number, series: 'gross' | 'share' } | null
  const [hoveredDot, setHoveredDot] = useState(null)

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

  // Kalkulasi posisi tooltip mini tepat di samping titik yang di-hover
  const activePoint = hoveredDot
    ? hoveredDot.series === 'gross'
      ? grossPoints[hoveredDot.index]
      : sharePoints[hoveredDot.index]
    : null

  const activeItem = hoveredDot ? data[hoveredDot.index] : null
  const activeValue = hoveredDot
    ? hoveredDot.series === 'gross'
      ? activeItem?.gross_sales
      : activeItem?.tenant_share
    : 0

  const tooltipText = activeItem ? formatRupiah(activeValue) : ''
  const tooltipWidth = Math.max(96, tooltipText.length * 6.8 + 20)
  const tooltipHeight = 24
  const placeLeft = activePoint ? activePoint.x + tooltipWidth + 14 > width - 8 : false
  const tooltipX = activePoint
    ? placeLeft
      ? activePoint.x - tooltipWidth - 10
      : activePoint.x + 10
    : 0
  const tooltipY = activePoint
    ? Math.min(padY + chartH - tooltipHeight, Math.max(6, activePoint.y - tooltipHeight / 2))
    : 0

  return (
    <div className="relative w-full">
      {/* Legenda */}
      <div className="mb-3 flex flex-wrap items-center justify-end gap-5 text-xs font-medium">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" />
          <span className="text-slate-700">{primaryLabel}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-sky-500" />
          <span className="text-slate-700">{secondaryLabel}</span>
        </div>
      </div>

      {/* Kanvas SVG */}
      <div className="w-full overflow-x-auto">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full min-w-[540px] h-auto select-none">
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

          {/* Area & Garis Atas (Omset / Total Penjualan) */}
          {areaPath && <path d={areaPath} fill="url(#tenantGrossGrad)" />}
          <path
            d={grossPath}
            fill="none"
            stroke="#059669"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Garis Bawah (Pendapatan Restoran / Hak Tenant) */}
          <path
            d={sharePath}
            fill="none"
            stroke="#0ea5e9"
            strokeWidth="2"
            strokeDasharray="5 3"
            strokeLinecap="round"
          />

          {/* Garis Bantu Vertikal Halus Saat Hover */}
          {activePoint && (
            <line
              x1={activePoint.x}
              y1={padY}
              x2={activePoint.x}
              y2={padY + chartH}
              stroke="#cbd5e1"
              strokeWidth="1"
              strokeDasharray="3 3"
              className="pointer-events-none"
            />
          )}

          {/* Label Sumbu X & Titik Interaktif Individu */}
          {data.map((d, i) => {
            const gp = grossPoints[i]
            const sp = sharePoints[i]
            const isGrossHovered =
              hoveredDot?.index === i && hoveredDot?.series === 'gross'
            const isShareHovered =
              hoveredDot?.index === i && hoveredDot?.series === 'share'
            const isDateActive = hoveredDot?.index === i

            return (
              <g key={i}>
                {(!isDateActive && data.length > 15 && i % 2 !== 0 && i !== data.length - 1) ? null : (
                  <text
                    x={gp.x}
                    y={height - 6}
                    textAnchor="middle"
                    className={`text-[10px] pointer-events-none ${
                      isDateActive ? 'fill-slate-900 font-bold' : 'fill-slate-500'
                    }`}
                  >
                    {d.label}
                  </text>
                )}

                {/* Titik Bawah (Biru) + Hit Area Khusus Titik Biru */}
                <circle
                  cx={sp.x}
                  cy={sp.y}
                  r={isShareHovered ? 6 : 3.5}
                  fill="#0ea5e9"
                  stroke="#ffffff"
                  strokeWidth={isShareHovered ? 2 : 1}
                  className="pointer-events-none"
                />
                <circle
                  cx={sp.x}
                  cy={sp.y}
                  r="12"
                  fill="transparent"
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredDot({ index: i, series: 'share' })}
                  onMouseLeave={() => setHoveredDot(null)}
                />

                {/* Titik Atas (Hijau) + Hit Area Khusus Titik Hijau */}
                <circle
                  cx={gp.x}
                  cy={gp.y}
                  r={isGrossHovered ? 6 : 4}
                  fill="#059669"
                  stroke="#ffffff"
                  strokeWidth="2"
                  className="pointer-events-none"
                />
                <circle
                  cx={gp.x}
                  cy={gp.y}
                  r="12"
                  fill="transparent"
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredDot({ index: i, series: 'gross' })}
                  onMouseLeave={() => setHoveredDot(null)}
                />
              </g>
            )
          })}

          {/* Tooltip Mini Mengambang di Samping Titik yang Di-hover */}
          {activePoint && activeItem && (
            <g
              transform={`translate(${tooltipX}, ${tooltipY})`}
              className="pointer-events-none"
            >
              <rect
                width={tooltipWidth}
                height={tooltipHeight}
                rx="6"
                fill={hoveredDot?.series === 'gross' ? '#065f46' : '#0369a1'}
                fillOpacity="0.95"
              />
              <text
                x={tooltipWidth / 2}
                y={tooltipHeight / 2 + 3.5}
                textAnchor="middle"
                className="fill-white text-[10px] font-bold"
              >
                {tooltipText}
              </text>
            </g>
          )}
        </svg>
      </div>
    </div>
  )
}