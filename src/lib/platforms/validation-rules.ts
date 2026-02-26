import type { PublishPayload, ValidationError } from "./types";

export function validateInstagram(payload: PublishPayload): ValidationError[] {
  const errors: ValidationError[] = [];
  if (payload.content.length > 2200) {
    errors.push({ field: "content", message: "Instagram caption must be 2,200 characters or less" });
  }
  if (payload.mediaUrls.length === 0) {
    errors.push({ field: "media", message: "Instagram requires at least one image or video" });
  }
  if (payload.mediaUrls.length > 10) {
    errors.push({ field: "media", message: "Instagram allows a maximum of 10 images per carousel" });
  }
  return errors;
}

export function validateFacebook(payload: PublishPayload): ValidationError[] {
  const errors: ValidationError[] = [];
  if (payload.content.length > 63206) {
    errors.push({ field: "content", message: "Facebook post must be 63,206 characters or less" });
  }
  return errors;
}

export function validatePinterest(payload: PublishPayload): ValidationError[] {
  const errors: ValidationError[] = [];
  const data = payload.platformSpecificData || {};
  if (payload.content.length > 500) {
    errors.push({ field: "content", message: "Pinterest description must be 500 characters or less" });
  }
  if (data.title && (data.title as string).length > 100) {
    errors.push({ field: "title", message: "Pinterest title must be 100 characters or less" });
  }
  if (payload.mediaUrls.length === 0) {
    errors.push({ field: "media", message: "Pinterest requires an image" });
  }
  if (payload.mediaTypes.some((t) => t.startsWith("video"))) {
    errors.push({ field: "media", message: "Pinterest does not support video uploads via API" });
  }
  return errors;
}

export function validateGoogleBusiness(payload: PublishPayload): ValidationError[] {
  const errors: ValidationError[] = [];
  if (payload.content.length > 1500) {
    errors.push({ field: "content", message: "Google Business post must be 1,500 characters or less" });
  }
  if (payload.mediaUrls.length > 1) {
    errors.push({ field: "media", message: "Google Business supports only one image per post via API" });
  }
  if (payload.mediaTypes.some((t) => t.startsWith("video"))) {
    errors.push({ field: "media", message: "Google Business does not support video via API" });
  }
  return errors;
}

export function validateTikTok(payload: PublishPayload): ValidationError[] {
  const errors: ValidationError[] = [];
  if (payload.content.length > 2200) {
    errors.push({ field: "content", message: "TikTok caption must be 2,200 characters or less" });
  }
  if (payload.mediaUrls.length === 0) {
    errors.push({ field: "media", message: "TikTok requires a video" });
  }
  if (payload.mediaTypes.some((t) => t.startsWith("image"))) {
    errors.push({ field: "media", message: "TikTok only supports video content" });
  }
  return errors;
}

export function validateYouTube(payload: PublishPayload): ValidationError[] {
  const errors: ValidationError[] = [];
  const data = payload.platformSpecificData || {};
  if (payload.content.length > 5000) {
    errors.push({ field: "content", message: "YouTube description must be 5,000 characters or less" });
  }
  if (data.title && (data.title as string).length > 100) {
    errors.push({ field: "title", message: "YouTube title must be 100 characters or less" });
  }
  if (!data.title) {
    errors.push({ field: "title", message: "YouTube requires a title" });
  }
  if (payload.mediaUrls.length === 0) {
    errors.push({ field: "media", message: "YouTube requires a video" });
  }
  if (payload.mediaTypes.some((t) => t.startsWith("image"))) {
    errors.push({ field: "media", message: "YouTube only supports video content" });
  }
  return errors;
}
