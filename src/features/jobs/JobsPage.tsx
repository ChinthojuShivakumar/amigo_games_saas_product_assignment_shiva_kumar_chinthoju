import { useState, useEffect, useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Zap, Play, RefreshCw, CheckCircle2, XCircle, Clock, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import LoadingState from '@/components/LoadingState';
import ErrorState from '@/components/ErrorState';
import EmptyState from '@/components/EmptyState';
import { fetchJobs, createJob, pollJobStatus } from '@/features/services';
import { getCampaignsData } from '@/features/mockData';
import { Job, JobStatus } from '@/features/types';
import { usePolling } from '@/features/hooks';
import { toast } from 'sonner';

const statusIcons: Record<JobStatus, typeof Clock> = {
  pending: Clock,
  processing: Loader2,
  completed: CheckCircle2,
  failed: XCircle,
};

const statusColors: Record<JobStatus, string> = {
  pending: 'text-muted-foreground',
  processing: 'text-primary',
  completed: 'text-success',
  failed: 'text-destructive',
};

export default function JobsPage() {
  const queryClient = useQueryClient();
  const [selectedCampaign, setSelectedCampaign] = useState('');
  const [selectedJobType, setSelectedJobType] = useState('Data Sync');
  const [pollingJobIds, setPollingJobIds] = useState<Set<string>>(new Set());

  const { data: jobs, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['jobs'],
    queryFn: fetchJobs,
  });

  const campaigns = getCampaignsData();

  const handleCreateJob = async () => {
    if (!selectedCampaign) {
      toast.error('Please select a campaign');
      return;
    }
    try {
      const job = await createJob(selectedCampaign, selectedJobType);
      toast.success(`Job "${job.type}" created`);
      setPollingJobIds(prev => new Set(prev).add(job.id));
      queryClient.invalidateQueries({ queryKey: ['jobs'] });
    } catch (err) {
      toast.error('Failed to create job');
    }
  };

  // Polling for active jobs
  usePolling(
    async () => {
      if (pollingJobIds.size === 0) return true;

      const completedIds: string[] = [];
      for (const jobId of pollingJobIds) {
        try {
          const updated = await pollJobStatus(jobId);
          queryClient.invalidateQueries({ queryKey: ['jobs'] });

          if (updated.status === 'completed') {
            toast.success(`Job "${updated.type}" completed`);
            completedIds.push(jobId);
          } else if (updated.status === 'failed') {
            toast.error(`Job "${updated.type}" failed: ${updated.error}`);
            completedIds.push(jobId);
          }
        } catch {
          // continue polling
        }
      }

      if (completedIds.length > 0) {
        setPollingJobIds(prev => {
          const next = new Set(prev);
          completedIds.forEach(id => next.delete(id));
          return next;
        });
      }

      return false;
    },
    2000,
    pollingJobIds.size > 0
  );

  // Auto-poll processing/pending jobs on load
  useEffect(() => {
    if (jobs) {
      const activeJobs = jobs.filter(j => j.status === 'pending' || j.status === 'processing');
      if (activeJobs.length > 0) {
        setPollingJobIds(prev => {
          const next = new Set(prev);
          activeJobs.forEach(j => next.add(j.id));
          return next;
        });
      }
    }
  }, [jobs]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Job Simulation Engine</h1>
        <p className="text-sm text-muted-foreground mt-1">Create and monitor simulated background jobs</p>
      </div>

      {/* Create Job */}
      <div className="rounded-lg border border-border bg-card p-6 shadow-sm">
        <h2 className="text-sm font-semibold text-foreground mb-4">Create New Job</h2>
        <div className="flex flex-wrap items-end gap-4">
          <div className="min-w-[200px]">
            <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Campaign</label>
            <Select value={selectedCampaign} onValueChange={setSelectedCampaign}>
              <SelectTrigger><SelectValue placeholder="Select campaign..." /></SelectTrigger>
              <SelectContent>
                {campaigns.slice(0, 15).map(c => (
                  <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="min-w-[180px]">
            <label className="text-xs font-medium text-muted-foreground mb-1.5 block">Job Type</label>
            <Select value={selectedJobType} onValueChange={setSelectedJobType}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {['Data Sync', 'Report Generation', 'Audience Build', 'Creative Optimization', 'Budget Reallocation'].map(t => (
                  <SelectItem key={t} value={t}>{t}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <Button onClick={handleCreateJob}>
            <Play className="mr-2 h-4 w-4" /> Create Job
          </Button>
        </div>
      </div>

      {/* Jobs List */}
      {isLoading ? (
        <LoadingState message="Loading jobs..." />
      ) : isError ? (
        <ErrorState message={(error as Error).message} onRetry={() => refetch()} />
      ) : !jobs || jobs.length === 0 ? (
        <EmptyState title="No jobs yet" description="Create a job to get started." />
      ) : (
        <div className="space-y-3">
          {jobs.map(job => {
            const Icon = statusIcons[job.status];
            const isActive = job.status === 'pending' || job.status === 'processing';
            return (
              <div
                key={job.id}
                className="rounded-lg border border-border bg-card p-4 shadow-sm animate-slide-in"
              >
                <div className="flex items-center gap-4">
                  <div className={`flex-shrink-0 ${statusColors[job.status]}`}>
                    <Icon className={`h-5 w-5 ${job.status === 'processing' ? 'animate-spin' : ''}`} />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-sm font-medium text-foreground">{job.type}</span>
                      <span className="text-xs text-muted-foreground">• {job.campaignName}</span>
                    </div>
                    {isActive && (
                      <Progress value={job.progress} className="h-1.5 mt-1" />
                    )}
                    {job.error && (
                      <p className="text-xs text-destructive mt-1">{job.error}</p>
                    )}
                  </div>

                  <div className="text-right flex-shrink-0">
                    <span className={`text-xs font-medium capitalize ${statusColors[job.status]}`}>
                      {job.status}
                    </span>
                    {isActive && (
                      <p className="text-xs text-muted-foreground">{job.progress}%</p>
                    )}
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {new Date(job.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
