import type { PlatformAdapter, OAuthTokens, PublishPayload, PublishResult, ValidationError } from "./types";
import { validateGoogleBusiness } from "./validation-rules";

const AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const GBP_API = "https://mybusiness.googleapis.com/v4";

export class GoogleBusinessAdapter implements PlatformAdapter {
  readonly platformId = "google_business";
  readonly platformName = "Google Business";

  private get clientId() {
    return process.env.GOOGLE_CLIENT_ID || "";
  }
  private get clientSecret() {
    return process.env.GOOGLE_CLIENT_SECRET || "";
  }
  private get redirectUri() {
    return `${process.env.NEXTAUTH_URL}/api/platforms/google_business/callback`;
  }

  getAuthUrl(state: string): string {
    const params = new URLSearchParams({
      client_id: this.clientId,
      redirect_uri: this.redirectUri,
      scope: "https://www.googleapis.com/auth/business.manage",
      response_type: "code",
      access_type: "offline",
      prompt: "consent",
      state,
    });
    return `${AUTH_URL}?${params}`;
  }

  async exchangeCode(code: string): Promise<OAuthTokens> {
    const res = await fetch(TOKEN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        code,
        client_id: this.clientId,
        client_secret: this.clientSecret,
        redirect_uri: this.redirectUri,
        grant_type: "authorization_code",
      }),
    });

    const data = await res.json();
    if (!res.ok) throw new Error(data.error_description || "Failed to exchange Google code");

    // Get account info
    const accountsRes = await fetch(`${GBP_API}/accounts`, {
      headers: { Authorization: `Bearer ${data.access_token}` },
    });
    const accounts = await accountsRes.json();
    const account = accounts.accounts?.[0];

    // Get locations
    let locations: unknown[] = [];
    if (account) {
      const locRes = await fetch(`${GBP_API}/${account.name}/locations`, {
        headers: { Authorization: `Bearer ${data.access_token}` },
      });
      const locData = await locRes.json();
      locations = locData.locations || [];
    }

    return {
      accessToken: data.access_token,
      refreshToken: data.refresh_token,
      expiresAt: new Date(Date.now() + (data.expires_in || 3600) * 1000),
      platformAccountId: account?.name || "unknown",
      platformUsername: account?.accountName,
      metadata: { account, locations },
    };
  }

  async refreshAccessToken(refreshToken: string): Promise<OAuthTokens> {
    const res = await fetch(TOKEN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        refresh_token: refreshToken,
        client_id: this.clientId,
        client_secret: this.clientSecret,
        grant_type: "refresh_token",
      }),
    });

    const data = await res.json();
    if (!res.ok) throw new Error("Failed to refresh Google token");

    return {
      accessToken: data.access_token,
      expiresAt: new Date(Date.now() + (data.expires_in || 3600) * 1000),
      platformAccountId: "",
    };
  }

  validate(payload: PublishPayload): ValidationError[] {
    return validateGoogleBusiness(payload);
  }

  async publish(accessToken: string, payload: PublishPayload): Promise<PublishResult> {
    try {
      // Get first location
      const accountsRes = await fetch(`${GBP_API}/accounts`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      const accounts = await accountsRes.json();
      const account = accounts.accounts?.[0];

      if (!account) {
        return { success: false, error: "No Google Business account found" };
      }

      const locRes = await fetch(`${GBP_API}/${account.name}/locations`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      const locData = await locRes.json();
      const location = locData.locations?.[0];

      if (!location) {
        return { success: false, error: "No Google Business location found" };
      }

      const postBody: Record<string, unknown> = {
        languageCode: "en",
        summary: payload.content,
        topicType: "STANDARD",
      };

      if (payload.mediaUrls.length > 0) {
        postBody.media = [{ mediaFormat: "PHOTO", sourceUrl: payload.mediaUrls[0] }];
      }

      const data = payload.platformSpecificData || {};
      if (data.callToActionType && data.callToActionUrl) {
        postBody.callToAction = {
          actionType: data.callToActionType,
          url: data.callToActionUrl,
        };
      }

      const res = await fetch(`${GBP_API}/${location.name}/localPosts`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(postBody),
      });

      const result = await res.json();

      if (result.name) {
        return { success: true, platformPostId: result.name };
      }

      return { success: false, error: result.error?.message || "Failed to create Google Business post" };
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  }
}
