import { Loader2 } from 'lucide-react';



const STAT_ITEMS = [
  { label: 'Total Employees', key: 'totalEmployees' },
  { label: 'Total SL Taken',  key: 'totalSL' },
  { label: 'Total PL Taken',  key: 'totalPL' },
  { label: 'Leave Without Pay', key: 'totalLWP' },
];

export function StatsCards({ stats, isLoading }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
      {STAT_ITEMS.map(({ label, key }) => (
        <div key={key} className="bg-white border border-gray-200 p-4 rounded-lg">
          <div className="text-xs text-gray-500 mb-1">{label}</div>
          <div className="text-2xl font-semibold text-gray-900">
            {isLoading
              ? <Loader2 className="h-6 w-6 animate-spin" />
              : stats[key]}
          </div>
        </div>
      ))}
    </div>
  );
}