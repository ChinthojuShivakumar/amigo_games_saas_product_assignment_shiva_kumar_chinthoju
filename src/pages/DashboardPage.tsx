import { useQuery } from '@tanstack/react-query';
import { BarChart3, Megaphone, DollarSign, MousePointerClick, TrendingUp, Zap } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import LoadingState from '@/components/LoadingState';
import ErrorState from '@/components/ErrorState';
import { fetchCampaigns } from '@/features/services';
import { getCampaignsData } from '@/features/mockData';
import { useNavigate } from 'react-router-dom';

const COLORS = ['hsl(142, 72%, 40%)', 'hsl(38, 92%, 50%)', 'hsl(220, 16%, 73%)', 'hsl(199, 89%, 48%)', 'hsl(0, 72%, 51%)'];

export default function DashboardPage() {
  const navigate = useNavigate();
  const campaigns = getCampaignsData();

  const totalBudget = campaigns.reduce((s, c) => s + c.budget, 0);
  const totalSpent = campaigns.reduce((s, c) => s + c.spent, 0);
  const totalClicks = campaigns.reduce((s, c) => s + c.clicks, 0);
  const activeCampaigns = campaigns.filter(c => c.status === 'active').length;

  const statusData = [
    { name: 'Active', value: campaigns.filter(c => c.status === 'active').length },
    { name: 'Paused', value: campaigns.filter(c => c.status === 'paused').length },
    { name: 'Draft', value: campaigns.filter(c => c.status === 'draft').length },
    { name: 'Completed', value: campaigns.filter(c => c.status === 'completed').length },
    { name: 'Failed', value: campaigns.filter(c => c.status === 'failed').length },
  ].filter(d => d.value > 0);

  const typeData = [
    { name: 'Email', count: campaigns.filter(c => c.type === 'email').length },
    { name: 'Social', count: campaigns.filter(c => c.type === 'social').length },
    { name: 'Search', count: campaigns.filter(c => c.type === 'search').length },
    { name: 'Display', count: campaigns.filter(c => c.type === 'display').length },
  ];

  const stats = [
    { label: 'Total Campaigns', value: campaigns.length.toString(), icon: Megaphone, color: 'text-primary' },
    { label: 'Active', value: activeCampaigns.toString(), icon: TrendingUp, color: 'text-success' },
    { label: 'Total Budget', value: `$${(totalBudget / 1000).toFixed(0)}K`, icon: DollarSign, color: 'text-warning' },
    { label: 'Total Clicks', value: totalClicks.toLocaleString(), icon: MousePointerClick, color: 'text-info' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
        <p className="text-sm text-muted-foreground mt-1">Campaign performance overview</p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map(stat => (
          <div key={stat.label} className="rounded-lg border border-border bg-card p-5 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">{stat.label}</span>
              <stat.icon className={`h-4 w-4 ${stat.color}`} />
            </div>
            <p className="text-2xl font-bold text-foreground">{stat.value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Status distribution */}
        <div className="rounded-lg border border-border bg-card p-6 shadow-sm">
          <h3 className="text-sm font-semibold text-foreground mb-4">Campaign Status Distribution</h3>
          <ResponsiveContainer width="100%" height={250}>
            <PieChart>
              <Pie data={statusData} cx="50%" cy="50%" innerRadius={60} outerRadius={100} dataKey="value" paddingAngle={3}>
                {statusData.map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip contentStyle={{ borderRadius: '8px', fontSize: '12px' }} />
            </PieChart>
          </ResponsiveContainer>
          <div className="flex flex-wrap justify-center gap-4 mt-2">
            {statusData.map((d, i) => (
              <div key={d.name} className="flex items-center gap-1.5 text-xs">
                <div className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                <span className="text-muted-foreground">{d.name}: {d.value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Type breakdown */}
        <div className="rounded-lg border border-border bg-card p-6 shadow-sm">
          <h3 className="text-sm font-semibold text-foreground mb-4">Campaigns by Type</h3>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={typeData}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(220, 13%, 91%)" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip contentStyle={{ borderRadius: '8px', fontSize: '12px' }} />
              <Bar dataKey="count" fill="hsl(230, 72%, 52%)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Quick actions */}
      <div className="flex gap-3">
        <button
          onClick={() => navigate('/campaigns')}
          className="rounded-lg border border-border bg-card px-5 py-3 text-sm font-medium text-foreground hover:bg-muted transition-colors"
        >
          View All Campaigns →
        </button>
        <button
          onClick={() => navigate('/jobs')}
          className="rounded-lg border border-border bg-card px-5 py-3 text-sm font-medium text-foreground hover:bg-muted transition-colors"
        >
          <Zap className="inline h-4 w-4 mr-1.5" />
          Job Engine →
        </button>
      </div>
    </div>
  );
}
