import { useState, useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Save, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Campaign, CampaignStatus, CampaignType } from '@/features/types';
import { updateCampaign } from '@/features/services';
import { toast } from 'sonner';

interface Props {
  campaign: Campaign;
  onDirtyChange: (dirty: boolean) => void;
}

export default function CampaignOverviewTab({ campaign, onDirtyChange }: Props) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState({
    name: campaign.name,
    description: campaign.description,
    status: campaign.status,
    type: campaign.type,
    budget: campaign.budget.toString(),
    startDate: campaign.startDate,
    endDate: campaign.endDate,
    owner: campaign.owner,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const isDirty = JSON.stringify({
    name: campaign.name,
    description: campaign.description,
    status: campaign.status,
    type: campaign.type,
    budget: campaign.budget.toString(),
    startDate: campaign.startDate,
    endDate: campaign.endDate,
    owner: campaign.owner,
  }) !== JSON.stringify(form);

  useEffect(() => {
    onDirtyChange(isDirty);
  }, [isDirty, onDirtyChange]);

  const mutation = useMutation({
    mutationFn: (data: Partial<Campaign>) => updateCampaign(campaign.id, data),
    onSuccess: () => {
      toast.success('Campaign updated successfully');
      queryClient.invalidateQueries({ queryKey: ['campaign', campaign.id] });
      queryClient.invalidateQueries({ queryKey: ['campaigns'] });
    },
    onError: (err: Error) => {
      toast.error(`Save failed: ${err.message}`);
    },
  });

  const validate = (): boolean => {
    const errs: Record<string, string> = {};
    if (!form.name.trim()) errs.name = 'Name is required';
    if (!form.budget || isNaN(Number(form.budget)) || Number(form.budget) <= 0) errs.budget = 'Valid budget is required';
    if (!form.startDate) errs.startDate = 'Start date is required';
    if (!form.endDate) errs.endDate = 'End date is required';
    if (form.startDate && form.endDate && form.startDate > form.endDate) errs.endDate = 'End date must be after start date';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSave = () => {
    if (!validate()) return;
    mutation.mutate({
      name: form.name,
      description: form.description,
      status: form.status as CampaignStatus,
      type: form.type as CampaignType,
      budget: Number(form.budget),
      startDate: form.startDate,
      endDate: form.endDate,
      owner: form.owner,
    });
  };

  const set = (key: string, value: string) => {
    setForm(prev => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors(prev => { const n = { ...prev }; delete n[key]; return n; });
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div className="rounded-lg border border-border bg-card p-6 shadow-sm space-y-5">
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <Label htmlFor="name">Campaign Name</Label>
            <Input id="name" value={form.name} onChange={e => set('name', e.target.value)} className={errors.name ? 'border-destructive' : ''} />
            {errors.name && <p className="text-xs text-destructive mt-1">{errors.name}</p>}
          </div>

          <div>
            <Label>Status</Label>
            <Select value={form.status} onValueChange={v => set('status', v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {['active', 'paused', 'draft', 'completed'].map(s => (
                  <SelectItem key={s} value={s} className="capitalize">{s}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label>Type</Label>
            <Select value={form.type} onValueChange={v => set('type', v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {['email', 'social', 'search', 'display'].map(t => (
                  <SelectItem key={t} value={t} className="capitalize">{t}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="budget">Budget ($)</Label>
            <Input id="budget" type="number" value={form.budget} onChange={e => set('budget', e.target.value)} className={errors.budget ? 'border-destructive' : ''} />
            {errors.budget && <p className="text-xs text-destructive mt-1">{errors.budget}</p>}
          </div>

          <div>
            <Label htmlFor="owner">Owner</Label>
            <Input id="owner" value={form.owner} onChange={e => set('owner', e.target.value)} />
          </div>

          <div>
            <Label htmlFor="startDate">Start Date</Label>
            <Input id="startDate" type="date" value={form.startDate} onChange={e => set('startDate', e.target.value)} className={errors.startDate ? 'border-destructive' : ''} />
            {errors.startDate && <p className="text-xs text-destructive mt-1">{errors.startDate}</p>}
          </div>

          <div>
            <Label htmlFor="endDate">End Date</Label>
            <Input id="endDate" type="date" value={form.endDate} onChange={e => set('endDate', e.target.value)} className={errors.endDate ? 'border-destructive' : ''} />
            {errors.endDate && <p className="text-xs text-destructive mt-1">{errors.endDate}</p>}
          </div>

          <div className="col-span-2">
            <Label htmlFor="desc">Description</Label>
            <Textarea id="desc" value={form.description} onChange={e => set('description', e.target.value)} rows={3} />
          </div>
        </div>

        <div className="flex items-center gap-3 pt-2">
          <Button onClick={handleSave} disabled={!isDirty || mutation.isPending}>
            {mutation.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
            Save Changes
          </Button>
          {isDirty && <span className="text-xs text-warning">You have unsaved changes</span>}
        </div>
      </div>
    </div>
  );
}
