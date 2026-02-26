import type { PlatformAdapter, OAuthTokens, PublishPayload, PublishResult, ValidationError } from "./types";
import { validateTikTok } from "./validation-rules";

const AUTH_URL = "https://www.tiktok.com/v2/auth/authorize";
const TOKEN_URL = "https://open.tiktokapis.com/v2/oauth/token/";
const API_BASE = "https://open.tiktokapis.com/v2";

export class TikTokAdapter implements PlatformAdapter {
  readonly platformId = "tiktok";
  readonly platformName = "TikTok";

  private get clientKey() {
    return process.env.TIKTOK_CLIENT_KEY || "";
  }
  private get clientSecret() {
    return process.env.TIKTOK_CLIENT_SECRET || "";
  }
  private get redirectUri() {
    return `${process.env.NEXTAUTH_URL}/api/platforms/tiktok/callback`;
  }

  getAuthUrl(state: string): string {
    const params = new URLSearchParams({
      client_key: this.clientKey,
      redirect_uri: this.redirectUri,
      scope: "user.info.basic,video.publish",
      response_type: "code",
      state,
    });
    return `${AUTH_URL}?${params}`;
  }

  async exchangeCode(code: string): Promise<OAuthTokens> {
    const res = await fetch(TOKEN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_key: this.clientKey,
        client_secret: this.clientSecret,
        code,
        grant_type: "authorization_code",
        redirect_uri: this.redirectUri,
      }),
    });

    const data = await res.json();
    if (data.error) throw new Error(data.error_description || "Failed to exchange TikTok code");

    // Get user info
    const userRes = await fetch(`${API_BASE}/user/info/?fields=open_id,display_name,avatar_url`, {
      headers: { Authorization: `Bearer ${data.access_token}` },
    });
    const userData = await userRes.json();
    const user = userData.data?.user;

    return {
      accessToken: data.access_token,
      refreshToken: data.refresh_token,
      expiresAt: new Date(Date.now() + (data.expires_in || 86400) * 1000),
      platformAccountId: data.open_id,
      platformUsername: user?.display_name,
    };
  }

  async refreshAccessToken(refreshToken: string): Promise<OAuthTokens> {
    const res = await fetch(TOKEN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_key: this.clientKey,
        client_secret: this.clientSecret,
        refresh_token: refreshToken,
        grant_type: "refresh_token",
      }),
    });

    const data = await res.json();
    if (data.error) throw new Error("Failed to refresh TikTok token");

    return {
      accessToken: data.access_token,
      refreshToken: data.refresh_token,
      expiresAt: new Date(Date.now() + (data.expires_in || 86400) * 1000),
      platformAccountId: data.open_id || "",
    };
  }

  validate(payload: PublishPayload): ValidationError[] {
    return validateTikTok(payload);
  }

  async publish(accessToken: string, payload: PublishPayload): Promise<PublishResult> {
    try {
      // Step 1: Initialize upload via direct post
      const initRes = await fetch(`${API_BASE}/post/publish/video/init/`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          post_info: {
            title: payload.content,
            privacy_level: "PUBLIC_TO_EVERYONE",
            disable_duet: false,
            disable_comment: false,
            disable_stitch: false,
          },
          source_info: {
            source: "PULL_FROM_URL",
            video_url: payload.mediaUrls[0],
          },
        }),
      });

      const initData = await initRes.json();

      if (initData.data?.publish_id) {
        return { success: true, platformPostId: initData.data.publish_id };
      }

      return {
        success: false,
        error: initData.error?.message || "Failed to publish to TikTok",
      };
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  }
}
