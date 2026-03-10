import CampaignTable from '@/features/campaigns/CampaignTable';

export default function CampaignsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Campaigns</h1>
        <p className="text-sm text-muted-foreground mt-1">Manage and monitor all your campaigns</p>
      </div>
      <CampaignTable />
    </div>
  );
}
