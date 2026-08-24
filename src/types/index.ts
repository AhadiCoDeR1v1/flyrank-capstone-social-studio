export type Platform = "telegram" | "mock_x" | "mock_linkedin" | "x" | "linkedin" | "instagram";

export type VariantStatus = "draft" | "approved" | "rejected" | "published";

export type JobStatus = "pending" | "processing" | "completed" | "failed";

export interface Post {
  id: number;
  title: string;
  content: string;
  sourceUrl?: string;
  createdAt: string;
}

export interface Variant {
  id: number;
  postId: number;
  platform: Platform;
  text: string;
  hashtags: string[];
  status: VariantStatus;
  validationErrors?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface ConstraintProfile {
  platform: Platform;
  maxCharacters: number;
  minCharacters: number;
  maxHashtags: number;
  minHashtags: number;
  forbiddenWords?: string[];
  toneRules?: string[];
}

export interface ValidationResult {
  isValid: boolean;
  errors: string[];
  metrics: {
    charCount: number;
    hashtagCount: number;
  };
}

export interface ScheduledJob {
  id: number;
  variantId: number;
  slotTime: string;
  status: JobStatus;
  idempotencyKey: string;
  attemptCount: number;
  lastAttemptAt?: string;
  createdAt: string;
}

export interface PublishAttempt {
  id: number;
  jobId?: number;
  variantId: number;
  platform: Platform;
  idempotencyKey: string;
  success: boolean;
  externalPostId?: string;
  liveUrl?: string;
  error?: string;
  attemptedAt: string;
}

export interface PublishResult {
  success: boolean;
  platform: Platform;
  externalPostId?: string;
  liveUrl?: string;
  error?: string;
  rawResponse?: Record<string, any>;
}

export interface SocialPublisher {
  readonly platformName: Platform;
  publish(variant: Variant, idempotencyKey: string): Promise<PublishResult>;
}
