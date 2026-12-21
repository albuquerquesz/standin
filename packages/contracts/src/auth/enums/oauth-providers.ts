// Login providers the instance can offer. An instance has at most one OpenID
// Connect provider, so its identities need no issuer.
export const OAUTH_PROVIDERS = {
    GITHUB: "github",
    OIDC: "oidc",
} as const;
