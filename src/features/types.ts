export type CampaignStatus = 'active' | 'paused' | 'draft' | 'completed' | 'failed';
export type CampaignType = 'email' | 'social' | 'search' | 'display';
export type JobStatus = 'pending' | 'processing' | 'completed' | 'failed';

export interface Campaign {
  id: string;
  name: string;
  status: CampaignStatus;
  type: CampaignType;
  budget: number;
  spent: number;
  impressions: number;
  clicks: number;
  conversions: number;
  ctr: number;
  startDate: string;
  endDate: string;
  description: string;
  owner: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
}

export interface CampaignAsset {
  id: string;
  campaignId: string;
  name: string;
  type: 'image' | 'video' | 'document';
  size: number;
  uploadedAt: string;
  url: string;
}

export interface PerformanceMetric {
  date: string;
  impressions: number;
  clicks: number;
  conversions: number;
  spend: number;
}

export interface Job {
  id: string;
  campaignId: string;
  campaignName: string;
  type: string;
  status: JobStatus;
  progress: number;
  createdAt: string;
  completedAt?: string;
  error?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface CampaignFilters {
  search: string;
  status: CampaignStatus[];
  type: CampaignType[];
  sortBy: keyof Campaign;
  sortOrder: 'asc' | 'desc';
  page: number;
  pageSize: number;
}
