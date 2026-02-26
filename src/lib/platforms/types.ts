export interface OAuthConfig {
  authUrl: string;
  tokenUrl: string;
  clientId: string;
  clientSecret: string;
  scopes: string[];
  redirectUri: string;
}

export interface OAuthTokens {
  accessToken: string;
  refreshToken?: string;
  expiresAt?: Date;
  scopes?: string;
  platformAccountId: string;
  platformUsername?: string;
  metadata?: Record<string, unknown>;
}

export interface PublishResult {
  success: boolean;
  platformPostId?: string;
  error?: string;
}

export interface ValidationError {
  field: string;
  message: string;
}

export interface PublishPayload {
  content: string;
  mediaUrls: string[];
  mediaTypes: string[];
  platformSpecificData?: Record<string, unknown>;
}

export interface PlatformAdapter {
  readonly platformId: string;
  readonly platformName: string;

  /** Build the OAuth authorization URL */
  getAuthUrl(state: string): string;

  /** Exchange the auth code for tokens */
  exchangeCode(code: string): Promise<OAuthTokens>;

  /** Refresh an expired access token */
  refreshAccessToken(refreshToken: string): Promise<OAuthTokens>;

  /** Validate content before publishing */
  validate(payload: PublishPayload): ValidationError[];

  /** Publish content to the platform */
  publish(accessToken: string, payload: PublishPayload): Promise<PublishResult>;
}
