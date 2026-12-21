import { clearDiscoveryCache, discover } from "./operations/discover";
import { downloadAvatar } from "./operations/downloadAvatar";
import { exchangeCode } from "./operations/exchangeCode";
import { getAuthUrl } from "./operations/getAuthUrl";
import { clearKeySetCache, verifyIdToken } from "./operations/verifyIdToken";
import { getConfig, isConfigured } from "./utils/getConfig";

// Everything that talks to the OpenID Connect provider for the sign in. The
// provider reads its own environment variables and throws the OAuth errors of
// `@standin/contracts`.
export const OidcProvider = {
    // Whether the login is on. The single source of that decision.
    isConfigured,
    getConfig,
    discover,
    getAuthUrl,
    exchangeCode,
    verifyIdToken,
    downloadAvatar,
    // Forgets the discovery and the keys. For tests.
    clearCache: () => {
        clearDiscoveryCache();
        clearKeySetCache();
    },
};

export type { OidcAttempt, OidcClaims, OidcConfig } from "./types";
