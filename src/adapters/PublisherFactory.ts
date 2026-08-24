import { config } from "../config/index.js";
import { Platform } from "../types/index.js";
import { SocialPublisher } from "./SocialPublisher.js";
import { TelegramPublisher } from "./TelegramPublisher.js";
import { MockXPublisher } from "./MockXPublisher.js";
import { MockLinkedInPublisher } from "./MockLinkedInPublisher.js";

export class PublisherFactory {
  private static publisherRegistry: Map<Platform, SocialPublisher> = new Map([
    ["telegram", new TelegramPublisher()],
    ["mock_x", new MockXPublisher()],
    ["x", new MockXPublisher()],
    ["mock_linkedin", new MockLinkedInPublisher()],
    ["linkedin", new MockLinkedInPublisher()]
  ]);

  /**
   * Registers a custom publisher adapter.
   */
  public static registerPublisher(platform: Platform, publisher: SocialPublisher): void {
    this.publisherRegistry.set(platform, publisher);
  }

  /**
   * Gets publisher adapter for a given platform name or falls back to system configured publisher.
   */
  public static getPublisher(platform?: Platform): SocialPublisher {
    const targetPlatform = platform || config.activePublisher;
    const publisher = this.publisherRegistry.get(targetPlatform);

    if (!publisher) {
      throw new Error(`No publisher adapter registered for platform: '${targetPlatform}'`);
    }

    return publisher;
  }
}
