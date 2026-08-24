import { Platform, Variant, PublishResult } from "../types/index.js";
import { SocialPublisher } from "./SocialPublisher.js";

export class MockXPublisher implements SocialPublisher {
  readonly platformName: Platform = "mock_x";

  async publish(variant: Variant, idempotencyKey: string): Promise<PublishResult> {
    const formattedPost = `${variant.text}\n\n${variant.hashtags.join(" ")}`.trim();
    const mockPostId = `x_tweet_${Math.floor(100000 + Math.random() * 900000)}`;

    console.log(`\n[MockXPublisher] Simulating post to X / Twitter:`);
    console.log(`--------------------------------------------------`);
    console.log(formattedPost);
    console.log(`[Idempotency Key]: ${idempotencyKey}`);
    console.log(`--------------------------------------------------\n`);

    return {
      success: true,
      platform: this.platformName,
      externalPostId: mockPostId,
      liveUrl: `https://x.com/mock_user/status/${mockPostId}`,
      rawResponse: {
        mocked: true,
        platform: "mock_x",
        tweetLength: formattedPost.length,
        idempotencyKey
      }
    };
  }
}
