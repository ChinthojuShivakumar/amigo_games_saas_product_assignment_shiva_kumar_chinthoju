import { useState, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Search, Filter, X, ChevronDown } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { StatusBadge, TypeBadge } from '@/components/StatusBadge';
import LoadingState from '@/components/LoadingState';
import ErrorState from '@/components/ErrorState';
import EmptyState from '@/components/EmptyState';
import { useFilters, useSelection } from '@/features/store';
import { useDebounce } from '@/features/hooks';
import { fetchCampaigns, updateCampaignStatus } from '@/features/services';
import { Campaign, CampaignStatus, CampaignType } from '@/features/types';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

const statusOptions: CampaignStatus[] = ['active', 'paused', 'draft', 'completed', 'failed'];
const typeOptions: CampaignType[] = ['email', 'social', 'search', 'display'];
const sortOptions: { value: keyof Campaign; label: string }[] = [
  { value: 'name', label: 'Name' },
  { value: 'status', label: 'Status' },
  { value: 'budget', label: 'Budget' },
  { value: 'spent', label: 'Spent' },
  { value: 'ctr', label: 'CTR' },
  { value: 'startDate', label: 'Start Date' },
];

export default function CampaignTable() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { filters, setFilters, resetFilters } = useFilters();
  const { selectedIds, toggle, setAll, clear } = useSelection();
  const [searchInput, setSearchInput] = useState(filters.search);
  const [showFilters, setShowFilters] = useState(false);
  const debouncedSearch = useDebounce(searchInput, 300);

  // Sync debounced search to filters
  const effectiveFilters = { ...filters, search: debouncedSearch };

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['campaigns', effectiveFilters],
    queryFn: () => fetchCampaigns(effectiveFilters),
  });

  const bulkStatusMutation = useMutation({
    mutationFn: ({ ids, status }: { ids: string[]; status: CampaignStatus }) =>
      updateCampaignStatus(ids, status),
    onMutate: async ({ ids, status }) => {
      // Optimistic update
      await queryClient.cancelQueries({ queryKey: ['campaigns'] });
      const prev = queryClient.getQueryData(['campaigns', effectiveFilters]);
      queryClient.setQueryData(['campaigns', effectiveFilters], (old: any) => {
        if (!old) return old;
        return {
          ...old,
          data: old.data.map((c: Campaign) =>
            ids.includes(c.id) ? { ...c, status } : c
          ),
        };
      });
      return { prev };
    },
    onError: (_err, _vars, context) => {
      if (context?.prev) {
        queryClient.setQueryData(['campaigns', effectiveFilters], context.prev);
      }
      toast.error('Failed to update status. Please try again.');
    },
    onSuccess: () => {
      toast.success('Campaign status updated successfully');
      clear();
      queryClient.invalidateQueries({ queryKey: ['campaigns'] });
    },
  });

  const handleSort = useCallback((col: keyof Campaign) => {
    setFilters({
      sortBy: col,
      sortOrder: filters.sortBy === col && filters.sortOrder === 'asc' ? 'desc' : 'asc',
      page: 1,
    });
  }, [filters.sortBy, filters.sortOrder, setFilters]);

  const toggleStatusFilter = (s: CampaignStatus) => {
    const newStatus = filters.status.includes(s)
      ? filters.status.filter(x => x !== s)
      : [...filters.status, s];
    setFilters({ status: newStatus, page: 1 });
  };

  const toggleTypeFilter = (t: CampaignType) => {
    const newType = filters.type.includes(t)
      ? filters.type.filter(x => x !== t)
      : [...filters.type, t];
    setFilters({ type: newType, page: 1 });
  };

  const allSelected = data?.data && data.data.length > 0 && data.data.every(c => selectedIds.includes(c.id));

  const toggleAll = () => {
    if (!data?.data) return;
    if (allSelected) clear();
    else setAll(data.data.map(c => c.id));
  };

  const hasActiveFilters = filters.status.length > 0 || filters.type.length > 0;

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[240px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search campaigns..."
            value={searchInput}
            onChange={e => { setSearchInput(e.target.value); setFilters({ page: 1 }); }}
            className="pl-9"
          />
        </div>

        <Button
          variant={showFilters ? 'default' : 'outline'}
          size="sm"
          onClick={() => setShowFilters(!showFilters)}
        >
          <Filter className="mr-2 h-4 w-4" /> Filters
          {hasActiveFilters && (
            <span className="ml-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-primary-foreground text-primary text-xs">
              {filters.status.length + filters.type.length}
            </span>
          )}
        </Button>

        <Select value={`${filters.sortBy}-${filters.sortOrder}`} onValueChange={(v) => {
          const [sortBy, sortOrder] = v.split('-') as [keyof Campaign, 'asc' | 'desc'];
          setFilters({ sortBy, sortOrder, page: 1 });
        }}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Sort by..." />
          </SelectTrigger>
          <SelectContent>
            {sortOptions.map(opt => (
              <SelectItem key={`${opt.value}-asc`} value={`${opt.value}-asc`}>{opt.label} ↑</SelectItem>
            ))}
            {sortOptions.map(opt => (
              <SelectItem key={`${opt.value}-desc`} value={`${opt.value}-desc`}>{opt.label} ↓</SelectItem>
            ))}
          </SelectContent>
        </Select>

        {selectedIds.length > 0 && (
          <div className="flex items-center gap-2 ml-auto">
            <span className="text-sm text-muted-foreground">{selectedIds.length} selected</span>
            {statusOptions.filter(s => s !== 'failed').map(s => (
              <Button
                key={s}
                variant="outline"
                size="sm"
                onClick={() => bulkStatusMutation.mutate({ ids: selectedIds, status: s })}
                disabled={bulkStatusMutation.isPending}
              >
                Set {s}
              </Button>
            ))}
            <Button variant="ghost" size="sm" onClick={clear}>
              <X className="h-4 w-4" />
            </Button>
          </div>
        )}
      </div>

      {/* Filter panel */}
      {showFilters && (
        <div className="rounded-lg border border-border bg-card p-4 animate-slide-in">
          <div className="flex flex-wrap gap-6">
            <div>
              <p className="text-xs font-medium text-muted-foreground mb-2 uppercase tracking-wide">Status</p>
              <div className="flex flex-wrap gap-2">
                {statusOptions.map(s => (
                  <button
                    key={s}
                    onClick={() => toggleStatusFilter(s)}
                    className={`rounded-full px-3 py-1 text-xs font-medium border transition-colors ${
                      filters.status.includes(s)
                        ? 'bg-primary text-primary-foreground border-primary'
                        : 'bg-card text-foreground border-border hover:bg-muted'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground mb-2 uppercase tracking-wide">Type</p>
              <div className="flex flex-wrap gap-2">
                {typeOptions.map(t => (
                  <button
                    key={t}
                    onClick={() => toggleTypeFilter(t)}
                    className={`rounded-full px-3 py-1 text-xs font-medium border transition-colors capitalize ${
                      filters.type.includes(t)
                        ? 'bg-primary text-primary-foreground border-primary'
                        : 'bg-card text-foreground border-border hover:bg-muted'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>
            <div className="ml-auto flex items-end">
              <Button variant="ghost" size="sm" onClick={() => { resetFilters(); setSearchInput(''); }}>
                Clear all
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Table */}
      {isLoading ? (
        <LoadingState message="Loading campaigns..." />
      ) : isError ? (
        <ErrorState message={(error as Error).message} onRetry={() => refetch()} />
      ) : !data || data.data.length === 0 ? (
        <EmptyState title="No campaigns found" description="Try adjusting your search or filters." />
      ) : (
        <>
          <div className="rounded-lg border border-border bg-card overflow-hidden shadow-sm">
            <div className="overflow-x-auto scrollbar-thin">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/50">
                    <th className="w-10 px-4 py-3">
                      <Checkbox
                        checked={allSelected}
                        onCheckedChange={toggleAll}
                      />
                    </th>
                    {[
                      { key: 'name', label: 'Campaign' },
                      { key: 'status', label: 'Status' },
                      { key: 'type', label: 'Type' },
                      { key: 'budget', label: 'Budget' },
                      { key: 'spent', label: 'Spent' },
                      { key: 'ctr', label: 'CTR' },
                      { key: 'startDate', label: 'Start' },
                    ].map(col => (
                      <th
                        key={col.key}
                        onClick={() => handleSort(col.key as keyof Campaign)}
                        className="px-4 py-3 text-left font-medium text-muted-foreground cursor-pointer hover:text-foreground transition-colors select-none whitespace-nowrap"
                      >
                        <span className="inline-flex items-center gap-1">
                          {col.label}
                          {filters.sortBy === col.key && (
                            <ChevronDown className={`h-3.5 w-3.5 transition-transform ${filters.sortOrder === 'asc' ? 'rotate-180' : ''}`} />
                          )}
                        </span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.data.map(campaign => (
                    <tr
                      key={campaign.id}
                      className="border-b border-border last:border-0 hover:bg-muted/30 transition-colors cursor-pointer"
                      onClick={() => navigate(`/campaigns/${campaign.id}`)}
                    >
                      <td className="px-4 py-3" onClick={e => e.stopPropagation()}>
                        <Checkbox
                          checked={selectedIds.includes(campaign.id)}
                          onCheckedChange={() => toggle(campaign.id)}
                        />
                      </td>
                      <td className="px-4 py-3">
                        <div>
                          <p className="font-medium text-foreground">{campaign.name}</p>
                          <p className="text-xs text-muted-foreground">{campaign.owner}</p>
                        </div>
                      </td>
                      <td className="px-4 py-3"><StatusBadge status={campaign.status} /></td>
                      <td className="px-4 py-3"><TypeBadge type={campaign.type} /></td>
                      <td className="px-4 py-3 font-mono text-xs">${campaign.budget.toLocaleString()}</td>
                      <td className="px-4 py-3 font-mono text-xs">${campaign.spent.toLocaleString()}</td>
                      <td className="px-4 py-3 font-mono text-xs">{campaign.ctr}%</td>
                      <td className="px-4 py-3 text-xs text-muted-foreground whitespace-nowrap">{campaign.startDate}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              Showing {(data.page - 1) * data.pageSize + 1}–{Math.min(data.page * data.pageSize, data.total)} of {data.total}
            </p>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={data.page <= 1}
                onClick={() => setFilters({ page: data.page - 1 })}
              >
                Previous
              </Button>
              {Array.from({ length: Math.min(data.totalPages, 5) }, (_, i) => {
                const pageNum = i + 1;
                return (
                  <Button
                    key={pageNum}
                    variant={data.page === pageNum ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setFilters({ page: pageNum })}
                    className="w-9"
                  >
                    {pageNum}
                  </Button>
                );
              })}
              {data.totalPages > 5 && <span className="text-muted-foreground">...</span>}
              <Button
                variant="outline"
                size="sm"
                disabled={data.page >= data.totalPages}
                onClick={() => setFilters({ page: data.page + 1 })}
              >
                Next
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
