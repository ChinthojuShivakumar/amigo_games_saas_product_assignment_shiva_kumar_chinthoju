import { useQuery } from '@tanstack/react-query';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import LoadingState from '@/components/LoadingState';
import ErrorState from '@/components/ErrorState';
import EmptyState from '@/components/EmptyState';
import { fetchPerformanceMetrics } from '@/features/services';

export default function CampaignPerformanceTab({ campaignId }: { campaignId: string }) {
  const { data: metrics, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['performance', campaignId],
    queryFn: () => fetchPerformanceMetrics(campaignId),
  });

  if (isLoading) return <LoadingState message="Loading performance data..." />;
  if (isError) return <ErrorState message={(error as Error).message} onRetry={() => refetch()} />;
  if (!metrics || metrics.length === 0) return <EmptyState title="No performance data" description="Data will appear once the campaign starts running." />;

  const totalImpressions = metrics.reduce((s, m) => s + m.impressions, 0);
  const totalClicks = metrics.reduce((s, m) => s + m.clicks, 0);
  const totalConversions = metrics.reduce((s, m) => s + m.conversions, 0);
  const totalSpend = metrics.reduce((s, m) => s + m.spend, 0);

  const statCards = [
    { label: 'Impressions', value: totalImpressions.toLocaleString(), color: 'text-primary' },
    { label: 'Clicks', value: totalClicks.toLocaleString(), color: 'text-info' },
    { label: 'Conversions', value: totalConversions.toLocaleString(), color: 'text-success' },
    { label: 'Total Spend', value: `$${totalSpend.toLocaleString()}`, color: 'text-warning' },
  ];

  return (
    <div className="space-y-6">
      {/* Summary cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map(card => (
          <div key={card.label} className="rounded-lg border border-border bg-card p-4 shadow-sm">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">{card.label}</p>
            <p className={`text-2xl font-bold mt-1 ${card.color}`}>{card.value}</p>
          </div>
        ))}
      </div>

      {/* Impressions & Clicks chart */}
      <div className="rounded-lg border border-border bg-card p-6 shadow-sm">
        <h3 className="text-sm font-semibold text-foreground mb-4">Impressions & Clicks Over Time</h3>
        <ResponsiveContainer width="100%" height={300}>
          <AreaChart data={metrics}>
            <defs>
              <linearGradient id="gradImpressions" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="hsl(230, 72%, 52%)" stopOpacity={0.2} />
                <stop offset="95%" stopColor="hsl(230, 72%, 52%)" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="gradClicks" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="hsl(199, 89%, 48%)" stopOpacity={0.2} />
                <stop offset="95%" stopColor="hsl(199, 89%, 48%)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(220, 13%, 91%)" />
            <XAxis dataKey="date" tick={{ fontSize: 11 }} tickFormatter={d => d.slice(5)} />
            <YAxis tick={{ fontSize: 11 }} />
            <Tooltip contentStyle={{ borderRadius: '8px', fontSize: '12px' }} />
            <Area type="monotone" dataKey="impressions" stroke="hsl(230, 72%, 52%)" fill="url(#gradImpressions)" strokeWidth={2} />
            <Area type="monotone" dataKey="clicks" stroke="hsl(199, 89%, 48%)" fill="url(#gradClicks)" strokeWidth={2} />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Conversions bar chart */}
      <div className="rounded-lg border border-border bg-card p-6 shadow-sm">
        <h3 className="text-sm font-semibold text-foreground mb-4">Daily Conversions</h3>
        <ResponsiveContainer width="100%" height={250}>
          <BarChart data={metrics}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(220, 13%, 91%)" />
            <XAxis dataKey="date" tick={{ fontSize: 11 }} tickFormatter={d => d.slice(5)} />
            <YAxis tick={{ fontSize: 11 }} />
            <Tooltip contentStyle={{ borderRadius: '8px', fontSize: '12px' }} />
            <Bar dataKey="conversions" fill="hsl(142, 72%, 40%)" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
