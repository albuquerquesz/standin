import type { RequestHandler } from "express";
import {
    OAuthAccessDeniedError,
    OAuthExchangeFailedError,
    OAuthProviderDisabledError,
} from "@standin/contracts";
import { OidcProvider } from "@standin/infra";
import { buildWebRedirectUrl } from "@/lib/oauth/buildWebRedirectUrl";
import { readQueryString } from "@/lib/oauth/readQueryString";
import { resolveOAuthErrorCode } from "@/lib/oauth/resolveOAuthErrorCode";
import { sendError } from "@/utils/sendError";
import { createToken } from "../../services/createToken";
import { setTokenCookie } from "../../utils/setTokenCookie";
import { joinDefaultOrganization } from "../services/joinDefaultOrganization";
import { resolveUser } from "../services/resolveUser";
import { importOidcProfilePicture } from "../utils/importOidcProfilePicture";
import { consumeOidcStateCookie } from "../utils/oauthStateCookie";

export const callback: RequestHandler = async (req, res) => {
    if (!OidcProvider.isConfigured()) {
        return sendError({
            res,
            reportError: new OAuthProviderDisabledError(),
        });
    }

    try {
        const { verifier, nonce } = consumeOidcStateCookie(
            req,
            res,
            req.query.state
        );

        if (readQueryString(req.query.error) !== null) {
            throw new OAuthAccessDeniedError();
        }
        const code = readQueryString(req.query.code);
        if (!code) throw new OAuthExchangeFailedError();

        const idToken = await OidcProvider.exchangeCode({ code, verifier });
        const claims = await OidcProvider.verifyIdToken({ idToken, nonce });
        const { user, outcome } = await resolveUser(claims);

        await joinDefaultOrganization(user.id);

        // A new person always gets the photo. A person who just linked gets it
        // only when they have none. A person who was already linked keeps theirs.
        const needsPhoto =
            outcome === "created" ||
            (outcome === "linked" && user.profilePictureUrl === null);
        if (needsPhoto) await importOidcProfilePicture(user.id, claims.picture);

        setTokenCookie(res, createToken(user));
        res.redirect(buildWebRedirectUrl());
    } catch (error) {
        console.error("[OIDC login] sign in failed:", error);
        res.redirect(buildWebRedirectUrl(resolveOAuthErrorCode(error)));
    }
};
