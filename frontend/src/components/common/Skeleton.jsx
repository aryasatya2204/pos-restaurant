export const KpiSkeletonGrid = ({ count = 4 }) => (
  <div className={`grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-${count} gap-4 animate-pulse`}>
    {Array.from({ length: count }).map((_, idx) => (
      <div key={idx} className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex items-center gap-3">
          <div className="h-11 w-11 rounded-xl bg-slate-200" />
          <div className="space-y-2 flex-1">
            <div className="h-3 w-24 rounded bg-slate-200" />
            <div className="h-5 w-32 rounded bg-slate-200" />
          </div>
        </div>
      </div>
    ))}
  </div>
)

export const TableSkeletonRows = ({ rows = 5, cols = 5 }) => (
  <>
    {Array.from({ length: rows }).map((_, rIdx) => (
      <tr key={rIdx} className="animate-pulse">
        {Array.from({ length: cols }).map((__, cIdx) => (
          <td key={cIdx} className="px-5 py-4">
            <div className="h-3.5 w-full max-w-[140px] rounded bg-slate-200" />
          </td>
        ))}
      </tr>
    ))}
  </>
)

export const DashboardSkeleton = () => (
  <div className="space-y-6 animate-pulse">
    <KpiSkeletonGrid count={4} />
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <div className="lg:col-span-2 h-64 rounded-2xl border border-slate-200 bg-white p-5">
        <div className="h-4 w-48 rounded bg-slate-200 mb-4" />
        <div className="h-44 w-full rounded-xl bg-slate-100" />
      </div>
      <div className="h-64 rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
        <div className="h-4 w-36 rounded bg-slate-200" />
        <div className="h-12 w-full rounded-xl bg-slate-100" />
        <div className="h-12 w-full rounded-xl bg-slate-100" />
        <div className="h-12 w-full rounded-xl bg-slate-100" />
      </div>
    </div>
  </div>
)