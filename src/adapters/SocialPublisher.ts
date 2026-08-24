import { Platform, Variant, PublishResult } from "../types/index.js";

export interface SocialPublisher {
  readonly platformName: Platform;
  publish(variant: Variant, idempotencyKey: string): Promise<PublishResult>;
}
