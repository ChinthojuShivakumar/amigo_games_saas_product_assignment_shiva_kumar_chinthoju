import { useState, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Upload, File, Image, Video, Trash2, Loader2, X, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import {
  AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle,
  AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction,
} from '@/components/ui/alert-dialog';
import LoadingState from '@/components/LoadingState';
import ErrorState from '@/components/ErrorState';
import EmptyState from '@/components/EmptyState';
import { fetchAssets, uploadAsset, deleteAsset } from '@/features/services';
import { CampaignAsset } from '@/features/types';
import { toast } from 'sonner';

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}

const typeIcons = { image: Image, video: Video, document: File };

export default function CampaignAssetsTab({ campaignId }: { campaignId: string }) {
  const queryClient = useQueryClient();
  const [dragOver, setDragOver] = useState(false);
  const [uploading, setUploading] = useState<{ name: string; progress: number }[]>([]);
  const [deleteTarget, setDeleteTarget] = useState<CampaignAsset | null>(null);

  const { data: assets, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['assets', campaignId],
    queryFn: () => fetchAssets(campaignId),
  });

  const deleteMutation = useMutation({
    mutationFn: (assetId: string) => deleteAsset(assetId),
    onSuccess: () => {
      toast.success('Asset deleted');
      queryClient.invalidateQueries({ queryKey: ['assets', campaignId] });
      setDeleteTarget(null);
    },
    onError: (err: Error) => {
      toast.error(`Delete failed: ${err.message}`);
    },
  });

  const handleFiles = useCallback(async (files: FileList | null) => {
    if (!files) return;
    for (const file of Array.from(files)) {
      const uploadEntry = { name: file.name, progress: 0 };
      setUploading(prev => [...prev, uploadEntry]);

      try {
        await uploadAsset(campaignId, { name: file.name, size: file.size, type: file.type }, (pct) => {
          setUploading(prev => prev.map(u => u.name === file.name ? { ...u, progress: pct } : u));
        });
        toast.success(`${file.name} uploaded successfully`);
        queryClient.invalidateQueries({ queryKey: ['assets', campaignId] });
      } catch (err) {
        toast.error(`Failed to upload ${file.name}`);
      } finally {
        setTimeout(() => {
          setUploading(prev => prev.filter(u => u.name !== file.name));
        }, 1000);
      }
    }
  }, [campaignId, queryClient]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    handleFiles(e.dataTransfer.files);
  }, [handleFiles]);

  if (isLoading) return <LoadingState message="Loading assets..." />;
  if (isError) return <ErrorState message={(error as Error).message} onRetry={() => refetch()} />;

  return (
    <div className="space-y-6">
      {/* Drop zone */}
      <div
        onDragOver={e => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        className={`flex flex-col items-center justify-center rounded-lg border-2 border-dashed p-10 transition-colors ${
          dragOver ? 'border-primary bg-primary/5' : 'border-border bg-card hover:border-muted-foreground/30'
        }`}
      >
        <Upload className={`h-10 w-10 mb-3 ${dragOver ? 'text-primary' : 'text-muted-foreground'}`} />
        <p className="text-sm font-medium text-foreground mb-1">
          {dragOver ? 'Drop files here' : 'Drag & drop files here'}
        </p>
        <p className="text-xs text-muted-foreground mb-3">or</p>
        <Button variant="outline" size="sm" asChild>
          <label className="cursor-pointer">
            Browse Files
            <input type="file" multiple className="hidden" onChange={e => handleFiles(e.target.files)} />
          </label>
        </Button>
      </div>

      {/* Upload progress */}
      {uploading.length > 0 && (
        <div className="space-y-3">
          {uploading.map(u => (
            <div key={u.name} className="rounded-lg border border-border bg-card p-4 animate-slide-in">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-foreground truncate">{u.name}</span>
                {u.progress >= 100 ? (
                  <CheckCircle2 className="h-4 w-4 text-success" />
                ) : (
                  <span className="text-xs text-muted-foreground">{u.progress}%</span>
                )}
              </div>
              <Progress value={u.progress} className="h-1.5" />
            </div>
          ))}
        </div>
      )}

      {/* Assets list */}
      {!assets || assets.length === 0 ? (
        <EmptyState title="No assets yet" description="Upload files to get started." />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {assets.map(asset => {
            const Icon = typeIcons[asset.type];
            return (
              <div
                key={asset.id}
                className="rounded-lg border border-border bg-card p-4 hover:shadow-md transition-shadow animate-slide-in"
              >
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted flex-shrink-0">
                    <Icon className="h-5 w-5 text-muted-foreground" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{asset.name}</p>
                    <p className="text-xs text-muted-foreground">{formatFileSize(asset.size)}</p>
                    <p className="text-xs text-muted-foreground">{new Date(asset.uploadedAt).toLocaleDateString()}</p>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setDeleteTarget(asset)}
                    className="text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Delete confirmation */}
      <AlertDialog open={!!deleteTarget}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Asset</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{deleteTarget?.name}"? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setDeleteTarget(null)}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
              disabled={deleteMutation.isPending}
            >
              {deleteMutation.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
