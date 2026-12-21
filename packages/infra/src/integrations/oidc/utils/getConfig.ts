import {
    OIDC_CALLBACK_URL_ENV_VAR,
    OIDC_CLIENT_ID_ENV_VAR,
    OIDC_CLIENT_SECRET_ENV_VAR,
    OIDC_DEFAULT_LABEL,
    OIDC_ISSUER_ENV_VAR,
    OIDC_LABEL_ENV_VAR,
} from "../consts/env";
import type { OidcConfig } from "../types";
import { normalizeIssuer } from "./normalizeIssuer";

const readEnv = (name: string): string => process.env[name]?.trim() ?? "";

/**
 * The only source of the decision "login with OpenID Connect is on". It is on
 * when the issuer, the client id, the client secret and the callback URL are
 * all set. It is read at call time, so nothing is cached.
 */
export const getConfig = (): OidcConfig | null => {
    const issuer = normalizeIssuer(readEnv(OIDC_ISSUER_ENV_VAR));
    const clientId = readEnv(OIDC_CLIENT_ID_ENV_VAR);
    const clientSecret = readEnv(OIDC_CLIENT_SECRET_ENV_VAR);
    const callbackUrl = readEnv(OIDC_CALLBACK_URL_ENV_VAR);

    if (!issuer || !clientId || !clientSecret || !callbackUrl) return null;

    const label = readEnv(OIDC_LABEL_ENV_VAR) || OIDC_DEFAULT_LABEL;

    return { issuer, clientId, clientSecret, callbackUrl, label };
};

export const isConfigured = (): boolean => getConfig() !== null;
