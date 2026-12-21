import { buildCodeChallenge } from "../../oauth/pkce";
import { OIDC_CODE_CHALLENGE_METHOD, OIDC_SCOPES } from "../consts";
import type { OidcAttempt } from "../types";
import { requireConfig } from "../utils/requireConfig";
import { discover } from "./discover";

/**
 * The page of the provider where the person signs in. Throws
 * `OAuthProviderDisabledError` when the login is not configured and
 * `OAuthExchangeFailedError` when the provider cannot be discovered.
 */
export const getAuthUrl = async ({
    state,
    verifier,
    nonce,
}: OidcAttempt): Promise<string> => {
    const config = requireConfig();
    const discovery = await discover();

    const url = new URL(discovery.authorization_endpoint);
    url.searchParams.set("response_type", "code");
    url.searchParams.set("client_id", config.clientId);
    url.searchParams.set("redirect_uri", config.callbackUrl);
    url.searchParams.set("scope", OIDC_SCOPES);
    url.searchParams.set("state", state);
    url.searchParams.set("nonce", nonce);
    url.searchParams.set("code_challenge", buildCodeChallenge(verifier));
    url.searchParams.set("code_challenge_method", OIDC_CODE_CHALLENGE_METHOD);

    return url.toString();
};
