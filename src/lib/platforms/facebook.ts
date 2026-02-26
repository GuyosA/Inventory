import type { PlatformAdapter, OAuthTokens, PublishPayload, PublishResult, ValidationError } from "./types";
import { validateFacebook } from "./validation-rules";

const GRAPH_API = "https://graph.facebook.com/v21.0";
const AUTH_URL = "https://www.facebook.com/v21.0/dialog/oauth";
const TOKEN_URL = "https://graph.facebook.com/v21.0/oauth/access_token";

export class FacebookAdapter implements PlatformAdapter {
  readonly platformId = "facebook";
  readonly platformName = "Facebook";

  private get clientId() {
    return process.env.META_APP_ID || "";
  }
  private get clientSecret() {
    return process.env.META_APP_SECRET || "";
  }
  private get redirectUri() {
    return `${process.env.NEXTAUTH_URL}/api/platforms/facebook/callback`;
  }

  getAuthUrl(state: string): string {
    const params = new URLSearchParams({
      client_id: this.clientId,
      redirect_uri: this.redirectUri,
      scope: "pages_manage_posts,pages_read_engagement,pages_show_list",
      response_type: "code",
      state,
    });
    return `${AUTH_URL}?${params}`;
  }

  async exchangeCode(code: string): Promise<OAuthTokens> {
    const params = new URLSearchParams({
      client_id: this.clientId,
      client_secret: this.clientSecret,
      redirect_uri: this.redirectUri,
      code,
    });

    const res = await fetch(`${TOKEN_URL}?${params}`);
    const data = await res.json();

    if (!res.ok) throw new Error(data.error?.message || "Failed to exchange code");

    // Get user profile
    const profileRes = await fetch(`${GRAPH_API}/me?fields=id,name&access_token=${data.access_token}`);
    const profile = await profileRes.json();

    // Get pages the user manages (we publish to pages, not personal profiles)
    const pagesRes = await fetch(`${GRAPH_API}/me/accounts?access_token=${data.access_token}`);
    const pagesData = await pagesRes.json();
    const pages = pagesData.data || [];

    return {
      accessToken: data.access_token,
      expiresAt: data.expires_in ? new Date(Date.now() + data.expires_in * 1000) : undefined,
      platformAccountId: profile.id,
      platformUsername: profile.name,
      metadata: { pages },
    };
  }

  async refreshAccessToken(refreshToken: string): Promise<OAuthTokens> {
    const params = new URLSearchParams({
      grant_type: "fb_exchange_token",
      client_id: this.clientId,
      client_secret: this.clientSecret,
      fb_exchange_token: refreshToken,
    });

    const res = await fetch(`${TOKEN_URL}?${params}`);
    const data = await res.json();

    if (!res.ok) throw new Error("Failed to refresh Facebook token");

    return {
      accessToken: data.access_token,
      expiresAt: data.expires_in ? new Date(Date.now() + data.expires_in * 1000) : undefined,
      platformAccountId: "",
    };
  }

  validate(payload: PublishPayload): ValidationError[] {
    return validateFacebook(payload);
  }

  async publish(accessToken: string, payload: PublishPayload): Promise<PublishResult> {
    try {
      // Get the first page's access token
      const pagesRes = await fetch(`${GRAPH_API}/me/accounts?access_token=${accessToken}`);
      const pagesData = await pagesRes.json();
      const page = pagesData.data?.[0];

      if (!page) {
        return { success: false, error: "No Facebook Page found. Please connect a Page." };
      }

      const pageToken = page.access_token;
      const pageId = page.id;

      let result;

      if (payload.mediaUrls.length > 0) {
        if (payload.mediaTypes[0]?.startsWith("video")) {
          // Video post
          result = await fetch(`${GRAPH_API}/${pageId}/videos`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              file_url: payload.mediaUrls[0],
              description: payload.content,
              access_token: pageToken,
            }),
          });
        } else if (payload.mediaUrls.length === 1) {
          // Single photo post
          result = await fetch(`${GRAPH_API}/${pageId}/photos`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              url: payload.mediaUrls[0],
              message: payload.content,
              access_token: pageToken,
            }),
          });
        } else {
          // Multiple photo post
          const photoIds: string[] = [];
          for (const url of payload.mediaUrls) {
            const photoRes = await fetch(`${GRAPH_API}/${pageId}/photos`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                url,
                published: false,
                access_token: pageToken,
              }),
            });
            const photo = await photoRes.json();
            photoIds.push(photo.id);
          }

          result = await fetch(`${GRAPH_API}/${pageId}/feed`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              message: payload.content,
              attached_media: photoIds.map((id) => ({ media_fbid: id })),
              access_token: pageToken,
            }),
          });
        }
      } else {
        // Text-only post
        result = await fetch(`${GRAPH_API}/${pageId}/feed`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: payload.content,
            access_token: pageToken,
          }),
        });
      }

      const data = await result.json();

      if (data.id || data.post_id) {
        return { success: true, platformPostId: data.id || data.post_id };
      }

      return { success: false, error: data.error?.message || "Failed to publish to Facebook" };
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  }
}
