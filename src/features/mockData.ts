import { Campaign, CampaignAsset, PerformanceMetric, Job } from './types';

const owners = ['Alice Chen', 'Bob Smith', 'Carol Davis', 'Dan Wilson', 'Eve Martinez'];
const tags = ['Q1', 'Q2', 'Q3', 'Q4', 'brand', 'retargeting', 'awareness', 'conversion', 'holiday', 'launch'];

function randomFrom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randomTags(): string[] {
  const count = Math.floor(Math.random() * 3) + 1;
  const selected = new Set<string>();
  while (selected.size < count) selected.add(randomFrom(tags));
  return Array.from(selected);
}

export function generateCampaigns(count: number = 50): Campaign[] {
  const statuses: Campaign['status'][] = ['active', 'paused', 'draft', 'completed', 'failed'];
  const types: Campaign['type'][] = ['email', 'social', 'search', 'display'];
  const names = [
    'Spring Sale', 'Product Launch', 'Brand Awareness', 'Customer Retargeting',
    'Holiday Promo', 'Summer Collection', 'Year End Clearance', 'New User Onboarding',
    'Win-Back Campaign', 'Loyalty Rewards', 'Flash Sale', 'Referral Program',
    'Content Series', 'Webinar Promotion', 'Feature Announcement', 'Newsletter Boost',
    'Social Engagement', 'Search Optimization', 'Display Retarget', 'Cross-Sell Initiative'
  ];

  return Array.from({ length: count }, (_, i) => {
    const budget = Math.floor(Math.random() * 50000) + 1000;
    const spent = Math.floor(Math.random() * budget);
    const impressions = Math.floor(Math.random() * 500000) + 1000;
    const clicks = Math.floor(Math.random() * impressions * 0.05);
    const conversions = Math.floor(Math.random() * clicks * 0.15);
    const startDate = new Date(2025, Math.floor(Math.random() * 12), Math.floor(Math.random() * 28) + 1);
    const endDate = new Date(startDate.getTime() + (Math.floor(Math.random() * 90) + 7) * 86400000);

    return {
      id: `campaign-${i + 1}`,
      name: `${names[i % names.length]} ${Math.ceil((i + 1) / names.length) > 1 ? Math.ceil((i + 1) / names.length) : ''}`.trim(),
      status: randomFrom(statuses),
      type: randomFrom(types),
      budget,
      spent,
      impressions,
      clicks,
      conversions,
      ctr: clicks > 0 ? Number(((clicks / impressions) * 100).toFixed(2)) : 0,
      startDate: startDate.toISOString().split('T')[0],
      endDate: endDate.toISOString().split('T')[0],
      description: `Campaign for ${names[i % names.length].toLowerCase()} targeting key demographics with optimized messaging and creative assets.`,
      owner: randomFrom(owners),
      tags: randomTags(),
      createdAt: new Date(startDate.getTime() - 7 * 86400000).toISOString(),
      updatedAt: new Date().toISOString(),
    };
  });
}

export function generateAssets(campaignId: string): CampaignAsset[] {
  const assetTypes: CampaignAsset['type'][] = ['image', 'video', 'document'];
  const names = ['Banner_v1.png', 'Hero_image.jpg', 'Product_video.mp4', 'Brief.pdf', 'Social_post.png', 'Landing_mockup.jpg'];

  return Array.from({ length: Math.floor(Math.random() * 4) + 2 }, (_, i) => ({
    id: `asset-${campaignId}-${i}`,
    campaignId,
    name: names[i % names.length],
    type: randomFrom(assetTypes),
    size: Math.floor(Math.random() * 5000000) + 100000,
    uploadedAt: new Date(Date.now() - Math.floor(Math.random() * 30) * 86400000).toISOString(),
    url: '#',
  }));
}

export function generatePerformanceMetrics(days: number = 30): PerformanceMetric[] {
  return Array.from({ length: days }, (_, i) => {
    const date = new Date(Date.now() - (days - i - 1) * 86400000);
    const impressions = Math.floor(Math.random() * 20000) + 5000;
    const clicks = Math.floor(impressions * (Math.random() * 0.04 + 0.01));
    const conversions = Math.floor(clicks * (Math.random() * 0.12 + 0.02));
    return {
      date: date.toISOString().split('T')[0],
      impressions,
      clicks,
      conversions,
      spend: Number((Math.random() * 800 + 100).toFixed(2)),
    };
  });
}

export function generateJobs(campaigns: Campaign[]): Job[] {
  const types = ['Data Sync', 'Report Generation', 'Audience Build', 'Creative Optimization', 'Budget Reallocation'];
  return Array.from({ length: 8 }, (_, i) => {
    const campaign = randomFrom(campaigns);
    const statuses: Job['status'][] = ['pending', 'processing', 'completed', 'failed'];
    const status = randomFrom(statuses);
    return {
      id: `job-${i + 1}`,
      campaignId: campaign.id,
      campaignName: campaign.name,
      type: randomFrom(types),
      status,
      progress: status === 'completed' ? 100 : status === 'failed' ? Math.floor(Math.random() * 60) : status === 'processing' ? Math.floor(Math.random() * 80) + 10 : 0,
      createdAt: new Date(Date.now() - Math.floor(Math.random() * 10) * 86400000).toISOString(),
      completedAt: status === 'completed' ? new Date().toISOString() : undefined,
      error: status === 'failed' ? 'Simulated failure: Resource timeout' : undefined,
    };
  });
}

// Singleton data store
let _campaigns: Campaign[] | null = null;
let _jobs: Job[] | null = null;

export function getCampaignsData(): Campaign[] {
  if (!_campaigns) _campaigns = generateCampaigns(50);
  return _campaigns;
}

export function getJobsData(): Job[] {
  if (!_jobs) _jobs = generateJobs(getCampaignsData());
  return _jobs;
}

export function setCampaignsData(campaigns: Campaign[]) {
  _campaigns = campaigns;
}

export function setJobsData(jobs: Job[]) {
  _jobs = jobs;
}
