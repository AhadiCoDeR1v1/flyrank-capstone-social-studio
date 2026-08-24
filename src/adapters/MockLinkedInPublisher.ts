import { Platform, Variant, PublishResult } from "../types/index.js";
import { SocialPublisher } from "./SocialPublisher.js";

export class MockLinkedInPublisher implements SocialPublisher {
  readonly platformName: Platform = "mock_linkedin";

  async publish(variant: Variant, idempotencyKey: string): Promise<PublishResult> {
    const formattedPost = `${variant.text}\n\n${variant.hashtags.join(" ")}`.trim();
    const mockPostId = `urn:li:share:${Math.floor(1000000000 + Math.random() * 9000000000)}`;

    console.log(`\n[MockLinkedInPublisher] Simulating post to LinkedIn:`);
    console.log(`--------------------------------------------------`);
    console.log(formattedPost);
    console.log(`[Idempotency Key]: ${idempotencyKey}`);
    console.log(`--------------------------------------------------\n`);

    return {
      success: true,
      platform: this.platformName,
      externalPostId: mockPostId,
      liveUrl: `https://linkedin.com/feed/update/${mockPostId}`,
      rawResponse: {
        mocked: true,
        platform: "mock_linkedin",
        length: formattedPost.length,
        idempotencyKey
      }
    };
  }
}
