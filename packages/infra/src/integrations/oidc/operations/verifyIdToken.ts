import { createHash, timingSafeEqual } from "node:crypto";
import { createRemoteJWKSet, jwtVerify } from "jose";
import {
    OAuthExchangeFailedError,
    OAuthStateInvalidError,
} from "@standin/contracts";
import { OIDC_CLOCK_TOLERANCE_SECONDS } from "../consts/http";
import { IdTokenClaimsSchema } from "../schemas";
import type { OidcClaims, OidcKeySet } from "../types";
import { requireConfig } from "../utils/requireConfig";
import { discover } from "./discover";

type VerifyIdTokenInput = {
    idToken: string;
    // The nonce the attempt sent, from the state cookie.
    nonce: string;
};

// One key set per url: jose keeps the keys and refetches them on its own when
// a token names a key it does not know.
const keySets = new Map<string, OidcKeySet>();

const getKeySet = (jwksUri: string) => {
    const cached = keySets.get(jwksUri);
    if (cached) return cached;

    const keySet = createRemoteJWKSet(new URL(jwksUri));
    keySets.set(jwksUri, keySet);
    return keySet;
};

const digest = (value: string) => createHash("sha256").update(value).digest();

const isSameNonce = (expected: string, received: string): boolean =>
    timingSafeEqual(digest(expected), digest(received));

const readPayload = async (idToken: string) => {
    const config = requireConfig();
    const discovery = await discover();

    try {
        const { payload } = await jwtVerify(
            idToken,
            getKeySet(discovery.jwks_uri),
            {
                issuer: discovery.issuer,
                audience: config.clientId,
                clockTolerance: OIDC_CLOCK_TOLERANCE_SECONDS,
                requiredClaims: ["sub", "exp", "iat"],
            }
        );
        return payload;
    } catch (cause) {
        console.error("[OIDC login] id token refused:", cause);
        throw new OAuthExchangeFailedError();
    }
};

/**
 * Checks the id token: the signature against the keys of the provider, the
 * issuer, the audience (this client), the expiry and the nonce of the attempt.
 * A token that fails any of them is refused, and nothing in it is read.
 */
export const verifyIdToken = async ({
    idToken,
    nonce,
}: VerifyIdTokenInput): Promise<OidcClaims> => {
    const payload = await readPayload(idToken);

    const parsed = IdTokenClaimsSchema.safeParse(payload);
    if (!parsed.success) throw new OAuthExchangeFailedError();
    if (!isSameNonce(nonce, parsed.data.nonce)) {
        throw new OAuthStateInvalidError();
    }

    const claims = parsed.data;

    return {
        sub: claims.sub,
        email: claims.email ?? null,
        emailVerified:
            claims.email_verified === true || claims.email_verified === "true",
        name: claims.name ?? null,
        picture: claims.picture ?? null,
    };
};

/** Forgets every key set. For tests. */
export const clearKeySetCache = () => keySets.clear();
