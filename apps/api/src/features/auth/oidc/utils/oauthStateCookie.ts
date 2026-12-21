import type { Request, Response } from "express";
import { OAuthStateInvalidError } from "@standin/contracts";
import type { OidcAttempt } from "@standin/infra";
import {
    consumeOAuthCookie,
    createOAuthRandomValue,
    writeOAuthCookie,
} from "@/lib/oauth/stateCookie";
import {
    OIDC_STATE_COOKIE,
    OIDC_STATE_COOKIE_PARTS,
} from "../consts/oauthStateCookie";

/** Makes the `state`, the PKCE verifier and the nonce of one attempt. */
export const createOidcAttempt = (): OidcAttempt => ({
    state: createOAuthRandomValue(),
    verifier: createOAuthRandomValue(),
    nonce: createOAuthRandomValue(),
});

/** Keeps the attempt in a short lived httpOnly cookie until the callback. */
export const writeOidcStateCookie = (
    res: Response,
    { state, verifier, nonce }: OidcAttempt
) => {
    writeOAuthCookie(res, OIDC_STATE_COOKIE, [state, verifier, nonce]);
};

/**
 * Checks the `state` of the callback against the cookie and returns the
 * attempt. The cookie is single use, so it is cleared on every try. A missing
 * cookie, a malformed one or a different `state` is an
 * `OAuthStateInvalidError`.
 */
export const consumeOidcStateCookie = (
    req: Request,
    res: Response,
    receivedState: unknown
): OidcAttempt => {
    const parts = consumeOAuthCookie(
        req,
        res,
        OIDC_STATE_COOKIE,
        receivedState,
        OIDC_STATE_COOKIE_PARTS
    );
    if (!parts) throw new OAuthStateInvalidError();

    const [state, verifier, nonce] = parts;
    return { state, verifier, nonce };
};
