import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useParams, useNavigate, useBlocker } from 'react-router-dom';
import { ArrowLeft, Save, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { fetchCampaignById } from '@/features/services';
import LoadingState from '@/components/LoadingState';
import ErrorState from '@/components/ErrorState';
import CampaignOverviewTab from './CampaignOverviewTab';
import CampaignAssetsTab from './CampaignAssetsTab';
import CampaignPerformanceTab from './CampaignPerformanceTab';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from '@/components/ui/alert-dialog';

export default function CampaignDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('overview');
  const [isDirty, setIsDirty] = useState(false);

  const { data: campaign, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['campaign', id],
    queryFn: () => fetchCampaignById(id!),
    enabled: !!id,
  });

  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      isDirty && currentLocation.pathname !== nextLocation.pathname
  );

  if (isLoading) return <LoadingState message="Loading campaign..." />;
  if (isError) return <ErrorState message={(error as Error).message} onRetry={() => refetch()} />;
  if (!campaign) return <ErrorState message="Campaign not found" />;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="sm" onClick={() => {
          if (isDirty) {
            if (confirm('You have unsaved changes. Leave anyway?')) {
              setIsDirty(false);
              navigate('/campaigns');
            }
          } else {
            navigate('/campaigns');
          }
        }}>
          <ArrowLeft className="mr-2 h-4 w-4" /> Back
        </Button>
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-foreground">{campaign.name}</h1>
          <p className="text-sm text-muted-foreground">ID: {campaign.id}</p>
        </div>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="bg-muted">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="assets">Assets</TabsTrigger>
          <TabsTrigger value="performance">Performance</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="mt-6">
          <CampaignOverviewTab campaign={campaign} onDirtyChange={setIsDirty} />
        </TabsContent>

        <TabsContent value="assets" className="mt-6">
          <CampaignAssetsTab campaignId={campaign.id} />
        </TabsContent>

        <TabsContent value="performance" className="mt-6">
          <CampaignPerformanceTab campaignId={campaign.id} />
        </TabsContent>
      </Tabs>

      {/* Unsaved changes dialog */}
      <AlertDialog open={blocker.state === 'blocked'}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Unsaved Changes</AlertDialogTitle>
            <AlertDialogDescription>
              You have unsaved changes. Are you sure you want to leave this page?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => blocker.reset?.()}>Stay</AlertDialogCancel>
            <AlertDialogAction onClick={() => { setIsDirty(false); blocker.proceed?.(); }}>
              Leave
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
