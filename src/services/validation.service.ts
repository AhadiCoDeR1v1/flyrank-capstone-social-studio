import { PLATFORM_CONSTRAINTS } from "../config/constraints.js";
import { Platform, ValidationResult } from "../types/index.js";

export class ValidationService {
  public static validateVariant(platform: Platform, text: string, hashtags: string[] = []): ValidationResult {
    const profile = PLATFORM_CONSTRAINTS[platform];
    const errors: string[] = [];

    if (!profile) {
      return {
        isValid: false,
        errors: [`Unknown platform: '${platform}'`],
        metrics: { charCount: text.length, hashtagCount: hashtags.length }
      };
    }

    const fullText = hashtags.length > 0 && !text.includes("#") 
      ? `${text} ${hashtags.join(" ")}`
      : text;

    const charCount = fullText.length;
    
    // Extract all hashtags present in the text + hashtags array
    const textHashtags = (fullText.match(/#[a-zA-Z0-9_]+/g) || []).map(h => h.toLowerCase());
    const allHashtags = Array.from(new Set([...textHashtags, ...hashtags.map(h => h.toLowerCase())]));
    const hashtagCount = allHashtags.length;

    // 1. Length checks
    if (charCount > profile.maxCharacters) {
      errors.push(`Character count (${charCount}) exceeds maximum allowed limit of ${profile.maxCharacters} for ${platform}.`);
    }

    if (charCount < profile.minCharacters) {
      errors.push(`Character count (${charCount}) is below the minimum required limit of ${profile.minCharacters} for ${platform}.`);
    }

    // 2. Hashtag checks
    if (hashtagCount > profile.maxHashtags) {
      errors.push(`Hashtag count (${hashtagCount}) exceeds maximum allowed limit of ${profile.maxHashtags} for ${platform}.`);
    }

    if (hashtagCount < profile.minHashtags) {
      errors.push(`Platform ${platform} requires at least ${profile.minHashtags} hashtag(s), found ${hashtagCount}.`);
    }

    // 3. Forbidden words / tone checks
    if (profile.forbiddenWords && profile.forbiddenWords.length > 0) {
      const lowerText = fullText.toLowerCase();
      for (const word of profile.forbiddenWords) {
        if (lowerText.includes(word.toLowerCase())) {
          errors.push(`Content contains forbidden phrase or spam trigger: '${word}'`);
        }
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
      metrics: {
        charCount,
        hashtagCount
      }
    };
  }
}
