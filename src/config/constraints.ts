import { ConstraintProfile, Platform } from "../types/index.js";

export const PLATFORM_CONSTRAINTS: Record<Platform, ConstraintProfile> = {
  telegram: {
    platform: "telegram",
    maxCharacters: 4096,
    minCharacters: 1,
    maxHashtags: 10,
    minHashtags: 0
  },
  mock_x: {
    platform: "mock_x",
    maxCharacters: 280,
    minCharacters: 5,
    maxHashtags: 4,
    minHashtags: 0,
    forbiddenWords: ["guaranteed wealth", "100% free money", "dm for secret"]
  },
  x: {
    platform: "x",
    maxCharacters: 280,
    minCharacters: 5,
    maxHashtags: 4,
    minHashtags: 0,
    forbiddenWords: ["guaranteed wealth", "100% free money", "dm for secret"]
  },
  mock_linkedin: {
    platform: "mock_linkedin",
    maxCharacters: 3000,
    minCharacters: 20,
    maxHashtags: 5,
    minHashtags: 1
  },
  linkedin: {
    platform: "linkedin",
    maxCharacters: 3000,
    minCharacters: 20,
    maxHashtags: 5,
    minHashtags: 1
  },
  instagram: {
    platform: "instagram",
    maxCharacters: 2200,
    minCharacters: 10,
    maxHashtags: 30,
    minHashtags: 1
  }
};
