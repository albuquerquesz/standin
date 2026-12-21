// Every call to the provider gives up after this long, so an outage cannot
// hold a login request open.
export const OIDC_REQUEST_TIMEOUT_MS = 8000;

// The discovery document, under the issuer (OpenID Connect Discovery 1.0).
export const OIDC_DISCOVERY_PATH = "/.well-known/openid-configuration";

// The id token carries the e-mail and the profile, so nothing else is asked.
export const OIDC_SCOPES = "openid email profile";

// S256 is the only PKCE method the provider uses.
export const OIDC_CODE_CHALLENGE_METHOD = "S256";

// Room for a small clock difference between the two servers.
export const OIDC_CLOCK_TOLERANCE_SECONDS = 30;
