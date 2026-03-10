import { CampaignStatus, CampaignType } from '@/features/types';

const statusConfig: Record<CampaignStatus, { label: string; className: string }> = {
  active: { label: 'Active', className: 'bg-success/10 text-success' },
  paused: { label: 'Paused', className: 'bg-warning/10 text-warning' },
  draft: { label: 'Draft', className: 'bg-muted text-muted-foreground' },
  completed: { label: 'Completed', className: 'bg-info/10 text-info' },
  failed: { label: 'Failed', className: 'bg-destructive/10 text-destructive' },
};

export function StatusBadge({ status }: { status: CampaignStatus }) {
  const config = statusConfig[status];
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${config.className}`}>
      {config.label}
    </span>
  );
}

export function TypeBadge({ type }: { type: CampaignType }) {
  return (
    <span className="inline-flex items-center rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary capitalize">
      {type}
    </span>
  );
}
