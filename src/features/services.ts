import {
  Campaign, CampaignAsset, CampaignFilters, CampaignStatus, Job,
  PaginatedResponse, PerformanceMetric
} from './types';
import {
  getCampaignsData, setCampaignsData, getJobsData, setJobsData,
  generateAssets, generatePerformanceMetrics
} from './mockData';

// Simulate network delay
const delay = (ms: number = 600) => new Promise(res => setTimeout(res, ms + Math.random() * 400));

// Simulate random failure (10% chance)
const maybeFailWith = (rate = 0.1, msg = 'Simulated network error') => {
  if (Math.random() < rate) throw new Error(msg);
};

// ─── Campaign Service ────────────────────────────────────────────────
export async function fetchCampaigns(filters: CampaignFilters): Promise<PaginatedResponse<Campaign>> {
  await delay(500);
  maybeFailWith(0.05);

  let data = [...getCampaignsData()];

  // Search
  if (filters.search) {
    const q = filters.search.toLowerCase();
    data = data.filter(c => c.name.toLowerCase().includes(q) || c.owner.toLowerCase().includes(q));
  }

  // Filter by status
  if (filters.status.length > 0) {
    data = data.filter(c => filters.status.includes(c.status));
  }

  // Filter by type
  if (filters.type.length > 0) {
    data = data.filter(c => filters.type.includes(c.type));
  }

  // Sort
  data.sort((a, b) => {
    const aVal = a[filters.sortBy];
    const bVal = b[filters.sortBy];
    const order = filters.sortOrder === 'asc' ? 1 : -1;
    if (typeof aVal === 'string') return aVal.localeCompare(bVal as string) * order;
    return ((aVal as number) - (bVal as number)) * order;
  });

  const total = data.length;
  const totalPages = Math.ceil(total / filters.pageSize);
  const start = (filters.page - 1) * filters.pageSize;
  const paged = data.slice(start, start + filters.pageSize);

  return { data: paged, total, page: filters.page, pageSize: filters.pageSize, totalPages };
}

export async function fetchCampaignById(id: string): Promise<Campaign> {
  await delay(400);
  maybeFailWith(0.05);
  const campaign = getCampaignsData().find(c => c.id === id);
  if (!campaign) throw new Error('Campaign not found');
  return { ...campaign };
}

export async function updateCampaign(id: string, updates: Partial<Campaign>): Promise<Campaign> {
  await delay(800);
  maybeFailWith(0.1);
  const campaigns = getCampaignsData();
  const idx = campaigns.findIndex(c => c.id === id);
  if (idx === -1) throw new Error('Campaign not found');
  campaigns[idx] = { ...campaigns[idx], ...updates, updatedAt: new Date().toISOString() };
  setCampaignsData([...campaigns]);
  return { ...campaigns[idx] };
}

export async function updateCampaignStatus(ids: string[], status: CampaignStatus): Promise<Campaign[]> {
  await delay(600);
  maybeFailWith(0.08);
  const campaigns = getCampaignsData();
  const updated: Campaign[] = [];
  ids.forEach(id => {
    const idx = campaigns.findIndex(c => c.id === id);
    if (idx !== -1) {
      campaigns[idx] = { ...campaigns[idx], status, updatedAt: new Date().toISOString() };
      updated.push({ ...campaigns[idx] });
    }
  });
  setCampaignsData([...campaigns]);
  return updated;
}

// ─── Asset Service ───────────────────────────────────────────────────
export async function fetchAssets(campaignId: string): Promise<CampaignAsset[]> {
  await delay(500);
  maybeFailWith(0.05);
  return generateAssets(campaignId);
}

export async function uploadAsset(
  campaignId: string,
  file: { name: string; size: number; type: string },
  onProgress: (pct: number) => void
): Promise<CampaignAsset> {
  // Simulate upload progress
  for (let i = 0; i <= 100; i += 10) {
    await delay(150);
    onProgress(i);
  }
  maybeFailWith(0.1, 'Upload failed: Connection timeout');

  return {
    id: `asset-${campaignId}-${Date.now()}`,
    campaignId,
    name: file.name,
    type: file.type.startsWith('image') ? 'image' : file.type.startsWith('video') ? 'video' : 'document',
    size: file.size,
    uploadedAt: new Date().toISOString(),
    url: '#',
  };
}

export async function deleteAsset(assetId: string): Promise<void> {
  await delay(400);
  maybeFailWith(0.1);
}

// ─── Performance Service ─────────────────────────────────────────────
export async function fetchPerformanceMetrics(campaignId: string): Promise<PerformanceMetric[]> {
  await delay(700);
  maybeFailWith(0.08);
  return generatePerformanceMetrics(30);
}

// ─── Job Service ─────────────────────────────────────────────────────
export async function fetchJobs(): Promise<Job[]> {
  await delay(400);
  maybeFailWith(0.05);
  return [...getJobsData()];
}

export async function createJob(campaignId: string, type: string): Promise<Job> {
  await delay(300);
  const campaigns = getCampaignsData();
  const campaign = campaigns.find(c => c.id === campaignId);
  const job: Job = {
    id: `job-${Date.now()}`,
    campaignId,
    campaignName: campaign?.name || 'Unknown',
    type,
    status: 'pending',
    progress: 0,
    createdAt: new Date().toISOString(),
  };
  const jobs = getJobsData();
  jobs.unshift(job);
  setJobsData([...jobs]);
  return { ...job };
}

export async function pollJobStatus(jobId: string): Promise<Job> {
  await delay(1000);
  const jobs = getJobsData();
  const idx = jobs.findIndex(j => j.id === jobId);
  if (idx === -1) throw new Error('Job not found');

  const job = jobs[idx];
  if (job.status === 'pending') {
    job.status = 'processing';
    job.progress = 10;
  } else if (job.status === 'processing') {
    job.progress = Math.min(job.progress + Math.floor(Math.random() * 25) + 10, 100);
    if (job.progress >= 100) {
      // 20% chance of failure
      if (Math.random() < 0.2) {
        job.status = 'failed';
        job.error = 'Simulated failure: Resource exhausted';
      } else {
        job.status = 'completed';
        job.completedAt = new Date().toISOString();
      }
    }
  }

  setJobsData([...jobs]);
  return { ...job };
}
