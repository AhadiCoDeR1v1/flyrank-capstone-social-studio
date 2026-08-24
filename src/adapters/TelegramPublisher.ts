import { config } from "../config/index.js";
import { Platform, Variant, PublishResult } from "../types/index.js";
import { SocialPublisher } from "./SocialPublisher.js";

export class TelegramPublisher implements SocialPublisher {
  readonly platformName: Platform = "telegram";
  private botToken?: string;
  private chatId?: string;

  constructor(botToken?: string, chatId?: string) {
    this.botToken = botToken || config.telegram.botToken;
    this.chatId = chatId || config.telegram.chatId;
  }

  async publish(variant: Variant, idempotencyKey: string): Promise<PublishResult> {
    const messageText = `${variant.text}\n\n${variant.hashtags.join(" ")}`.trim();

    // If real credentials are provided, call Telegram Bot API
    if (this.botToken && this.chatId) {
      try {
        const url = `https://api.telegram.org/bot${this.botToken}/sendMessage`;
        const response = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chat_id: this.chatId,
            text: messageText,
            parse_mode: "Markdown"
          })
        });

        const data = await response.json() as any;

        if (!response.ok || !data.ok) {
          throw new Error(data.description || `Telegram API error with status ${response.status}`);
        }

        const messageId = data.result?.message_id;
        const channelUsername = data.result?.chat?.username || this.chatId.replace("@", "");
        const liveUrl = data.result?.chat?.username 
          ? `https://t.me/${channelUsername}/${messageId}`
          : `https://t.me/c/${this.chatId.replace("-100", "")}/${messageId}`;

        return {
          success: true,
          platform: this.platformName,
          externalPostId: String(messageId),
          liveUrl,
          rawResponse: data
        };
      } catch (err: any) {
        return {
          success: false,
          platform: this.platformName,
          error: `Telegram publish failed: ${err.message}`
        };
      }
    }

    // Fallback/Demo mode when token is not provided
    const simulatedMsgId = Math.floor(1000 + Math.random() * 9000);
    console.log(`\n[TelegramPublisher (Simulated)] Message sent to Telegram:`);
    console.log(`--------------------------------------------------`);
    console.log(messageText);
    console.log(`[Idempotency Key]: ${idempotencyKey}`);
    console.log(`--------------------------------------------------\n`);

    return {
      success: true,
      platform: this.platformName,
      externalPostId: String(simulatedMsgId),
      liveUrl: `https://t.me/social_media_studio_demo/${simulatedMsgId}`,
      rawResponse: {
        mocked: true,
        channel: "@social_media_studio_demo",
        message_id: simulatedMsgId
      }
    };
  }
}
