interface StatCardProps {
  label: string;
  value: number | string;
  detail?: string;
}

export function StatCard({ label, value, detail }: StatCardProps) {
  return (
    <div className="rounded-2xl border border-[#EBEAE6] bg-white p-5 shadow-[0_4px_20px_rgba(9,25,47,0.03)] dark:border-slate-800 dark:bg-[#111827]">
      <p className="text-xs font-medium text-[#5B6472] dark:text-slate-400">{label}</p>
      <p className="mt-1.5 font-display text-3xl font-bold tracking-tight text-[#09192F] tabular-nums dark:text-slate-50">
        {value}
      </p>
      {detail && <p className="mt-1 text-xs text-[#8C93A0] dark:text-slate-500">{detail}</p>}
    </div>
  );
}
