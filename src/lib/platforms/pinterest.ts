import type { PlatformAdapter, OAuthTokens, PublishPayload, PublishResult, ValidationError } from "./types";
import { validatePinterest } from "./validation-rules";

const API_BASE = "https://api.pinterest.com/v5";
const AUTH_URL = "https://www.pinterest.com/oauth";
const TOKEN_URL = "https://api.pinterest.com/v5/oauth/token";

export class PinterestAdapter implements PlatformAdapter {
  readonly platformId = "pinterest";
  readonly platformName = "Pinterest";

  private get clientId() {
    return process.env.PINTEREST_APP_ID || "";
  }
  private get clientSecret() {
    return process.env.PINTEREST_APP_SECRET || "";
  }
  private get redirectUri() {
    return `${process.env.NEXTAUTH_URL}/api/platforms/pinterest/callback`;
  }

  getAuthUrl(state: string): string {
    const params = new URLSearchParams({
      client_id: this.clientId,
      redirect_uri: this.redirectUri,
      scope: "boards:read,pins:read,pins:write",
      response_type: "code",
      state,
    });
    return `${AUTH_URL}?${params}`;
  }

  async exchangeCode(code: string): Promise<OAuthTokens> {
    const res = await fetch(TOKEN_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Authorization: `Basic ${Buffer.from(`${this.clientId}:${this.clientSecret}`).toString("base64")}`,
      },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        code,
        redirect_uri: this.redirectUri,
      }),
    });

    const data = await res.json();
    if (!res.ok) throw new Error(data.message || "Failed to exchange Pinterest code");

    const profileRes = await fetch(`${API_BASE}/user_account`, {
      headers: { Authorization: `Bearer ${data.access_token}` },
    });
    const profile = await profileRes.json();

    return {
      accessToken: data.access_token,
      refreshToken: data.refresh_token,
      expiresAt: new Date(Date.now() + (data.expires_in || 2592000) * 1000),
      platformAccountId: profile.username || profile.id,
      platformUsername: profile.username,
    };
  }

  async refreshAccessToken(refreshToken: string): Promise<OAuthTokens> {
    const res = await fetch(TOKEN_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
        Authorization: `Basic ${Buffer.from(`${this.clientId}:${this.clientSecret}`).toString("base64")}`,
      },
      body: new URLSearchParams({
        grant_type: "refresh_token",
        refresh_token: refreshToken,
      }),
    });

    const data = await res.json();
    if (!res.ok) throw new Error("Failed to refresh Pinterest token");

    return {
      accessToken: data.access_token,
      refreshToken: data.refresh_token,
      expiresAt: new Date(Date.now() + (data.expires_in || 2592000) * 1000),
      platformAccountId: "",
    };
  }

  validate(payload: PublishPayload): ValidationError[] {
    return validatePinterest(payload);
  }

  async publish(accessToken: string, payload: PublishPayload): Promise<PublishResult> {
    try {
      const data = payload.platformSpecificData || {};

      // Get first board
      const boardsRes = await fetch(`${API_BASE}/boards`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      const boards = await boardsRes.json();
      const boardId = (data.boardId as string) || boards.items?.[0]?.id;

      if (!boardId) {
        return { success: false, error: "No Pinterest board found. Create a board first." };
      }

      const pinData: Record<string, unknown> = {
        board_id: boardId,
        description: payload.content,
        media_source: {
          source_type: "image_url",
          url: payload.mediaUrls[0],
        },
      };

      if (data.title) pinData.title = data.title;
      if (data.link) pinData.link = data.link;

      const res = await fetch(`${API_BASE}/pins`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(pinData),
      });

      const result = await res.json();

      if (result.id) {
        return { success: true, platformPostId: result.id };
      }

      return { success: false, error: result.message || "Failed to create Pinterest pin" };
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  }
}
