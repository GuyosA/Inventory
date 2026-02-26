import type { PlatformAdapter, OAuthTokens, PublishPayload, PublishResult, ValidationError } from "./types";
import { validateInstagram } from "./validation-rules";

const GRAPH_API = "https://graph.instagram.com";
const META_AUTH = "https://www.instagram.com/oauth/authorize";
const META_TOKEN = "https://api.instagram.com/oauth/access_token";
const GRAPH_API_FB = "https://graph.facebook.com/v21.0";

export class InstagramAdapter implements PlatformAdapter {
  readonly platformId = "instagram";
  readonly platformName = "Instagram";

  private get clientId() {
    return process.env.META_APP_ID || "";
  }
  private get clientSecret() {
    return process.env.META_APP_SECRET || "";
  }
  private get redirectUri() {
    return `${process.env.NEXTAUTH_URL}/api/platforms/instagram/callback`;
  }

  getAuthUrl(state: string): string {
    const params = new URLSearchParams({
      client_id: this.clientId,
      redirect_uri: this.redirectUri,
      scope: "instagram_business_basic,instagram_business_content_publish",
      response_type: "code",
      state,
    });
    return `${META_AUTH}?${params}`;
  }

  async exchangeCode(code: string): Promise<OAuthTokens> {
    // Exchange for short-lived token
    const body = new URLSearchParams({
      client_id: this.clientId,
      client_secret: this.clientSecret,
      grant_type: "authorization_code",
      redirect_uri: this.redirectUri,
      code,
    });

    const res = await fetch(META_TOKEN, { method: "POST", body });
    const data = await res.json();

    if (!res.ok) throw new Error(data.error_message || "Failed to exchange code");

    // Exchange for long-lived token
    const longLivedRes = await fetch(
      `${GRAPH_API}/access_token?grant_type=ig_exchange_token&client_secret=${this.clientSecret}&access_token=${data.access_token}`
    );
    const longLivedData = await longLivedRes.json();

    // Get user profile
    const profileRes = await fetch(
      `${GRAPH_API}/me?fields=user_id,username&access_token=${longLivedData.access_token}`
    );
    const profile = await profileRes.json();

    return {
      accessToken: longLivedData.access_token,
      expiresAt: new Date(Date.now() + (longLivedData.expires_in || 5184000) * 1000),
      platformAccountId: profile.user_id || data.user_id,
      platformUsername: profile.username,
    };
  }

  async refreshAccessToken(refreshToken: string): Promise<OAuthTokens> {
    const res = await fetch(
      `${GRAPH_API}/refresh_access_token?grant_type=ig_refresh_token&access_token=${refreshToken}`
    );
    const data = await res.json();

    if (!res.ok) throw new Error("Failed to refresh Instagram token");

    return {
      accessToken: data.access_token,
      expiresAt: new Date(Date.now() + (data.expires_in || 5184000) * 1000),
      platformAccountId: "",
    };
  }

  validate(payload: PublishPayload): ValidationError[] {
    return validateInstagram(payload);
  }

  async publish(accessToken: string, payload: PublishPayload): Promise<PublishResult> {
    try {
      // Step 1: Get IG User ID
      const meRes = await fetch(`${GRAPH_API}/me?fields=user_id&access_token=${accessToken}`);
      const me = await meRes.json();
      const igUserId = me.user_id;

      let creationId: string;

      if (payload.mediaUrls.length === 1) {
        // Single image/video post
        const isVideo = payload.mediaTypes[0]?.startsWith("video");
        const params: Record<string, string> = {
          caption: payload.content,
          access_token: accessToken,
        };
        if (isVideo) {
          params.media_type = "VIDEO";
          params.video_url = payload.mediaUrls[0];
        } else {
          params.image_url = payload.mediaUrls[0];
        }

        const containerRes = await fetch(`${GRAPH_API}/${igUserId}/media`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(params),
        });
        const container = await containerRes.json();
        creationId = container.id;
      } else {
        // Carousel post
        const children: string[] = [];
        for (const url of payload.mediaUrls) {
          const containerRes = await fetch(`${GRAPH_API}/${igUserId}/media`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              image_url: url,
              is_carousel_item: true,
              access_token: accessToken,
            }),
          });
          const child = await containerRes.json();
          children.push(child.id);
        }

        const carouselRes = await fetch(`${GRAPH_API}/${igUserId}/media`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            media_type: "CAROUSEL",
            children: children.join(","),
            caption: payload.content,
            access_token: accessToken,
          }),
        });
        const carousel = await carouselRes.json();
        creationId = carousel.id;
      }

      // Step 2: Publish the container
      const publishRes = await fetch(`${GRAPH_API}/${igUserId}/media_publish`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ creation_id: creationId, access_token: accessToken }),
      });
      const published = await publishRes.json();

      if (published.id) {
        return { success: true, platformPostId: published.id };
      }

      return { success: false, error: published.error?.message || "Failed to publish" };
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  }
}
