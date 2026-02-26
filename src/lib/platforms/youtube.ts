import type { PlatformAdapter, OAuthTokens, PublishPayload, PublishResult, ValidationError } from "./types";
import { validateYouTube } from "./validation-rules";

const AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const YT_API = "https://www.googleapis.com/youtube/v3";
const YT_UPLOAD = "https://www.googleapis.com/upload/youtube/v3";

export class YouTubeAdapter implements PlatformAdapter {
  readonly platformId = "youtube";
  readonly platformName = "YouTube";

  private get clientId() {
    return process.env.GOOGLE_CLIENT_ID || "";
  }
  private get clientSecret() {
    return process.env.GOOGLE_CLIENT_SECRET || "";
  }
  private get redirectUri() {
    return `${process.env.NEXTAUTH_URL}/api/platforms/youtube/callback`;
  }

  getAuthUrl(state: string): string {
    const params = new URLSearchParams({
      client_id: this.clientId,
      redirect_uri: this.redirectUri,
      scope: "https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube",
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
    if (!res.ok) throw new Error(data.error_description || "Failed to exchange YouTube code");

    // Get channel info
    const channelRes = await fetch(
      `${YT_API}/channels?part=snippet&mine=true`,
      { headers: { Authorization: `Bearer ${data.access_token}` } }
    );
    const channelData = await channelRes.json();
    const channel = channelData.items?.[0];

    return {
      accessToken: data.access_token,
      refreshToken: data.refresh_token,
      expiresAt: new Date(Date.now() + (data.expires_in || 3600) * 1000),
      platformAccountId: channel?.id || "unknown",
      platformUsername: channel?.snippet?.title,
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
    if (!res.ok) throw new Error("Failed to refresh YouTube token");

    return {
      accessToken: data.access_token,
      expiresAt: new Date(Date.now() + (data.expires_in || 3600) * 1000),
      platformAccountId: "",
    };
  }

  validate(payload: PublishPayload): ValidationError[] {
    return validateYouTube(payload);
  }

  async publish(accessToken: string, payload: PublishPayload): Promise<PublishResult> {
    try {
      const data = payload.platformSpecificData || {};
      const tags = (data.tags as string)?.split(",").map((t: string) => t.trim()).filter(Boolean) || [];

      // Step 1: Initiate resumable upload
      const metadata = {
        snippet: {
          title: data.title || "Untitled Video",
          description: payload.content,
          tags,
          categoryId: (data.categoryId as string) || "22",
        },
        status: {
          privacyStatus: (data.privacyStatus as string) || "public",
          selfDeclaredMadeForKids: false,
        },
      };

      const initRes = await fetch(
        `${YT_UPLOAD}/videos?uploadType=resumable&part=snippet,status`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "Content-Type": "application/json",
            "X-Upload-Content-Type": "video/*",
          },
          body: JSON.stringify(metadata),
        }
      );

      const uploadUrl = initRes.headers.get("location");

      if (!uploadUrl) {
        return { success: false, error: "Failed to initiate YouTube upload session" };
      }

      // Step 2: Upload the video from URL
      // Fetch the video content first
      const videoRes = await fetch(payload.mediaUrls[0]);
      const videoBuffer = await videoRes.arrayBuffer();

      const uploadRes = await fetch(uploadUrl, {
        method: "PUT",
        headers: {
          "Content-Type": "video/*",
          "Content-Length": videoBuffer.byteLength.toString(),
        },
        body: videoBuffer,
      });

      const uploadData = await uploadRes.json();

      if (uploadData.id) {
        return { success: true, platformPostId: uploadData.id };
      }

      return { success: false, error: uploadData.error?.message || "Failed to upload to YouTube" };
    } catch (error) {
      return { success: false, error: (error as Error).message };
    }
  }
}
