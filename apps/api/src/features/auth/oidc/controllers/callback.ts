import type { RequestHandler } from "express";
import {
    OAuthAccessDeniedError,
    OAuthExchangeFailedError,
    OAuthProviderDisabledError,
} from "@standin/contracts";
import { OidcProvider } from "@standin/infra";
import { buildWebRedirectUrl } from "@/lib/oauth/buildWebRedirectUrl";
import { needsProfilePicture } from "@/lib/oauth/needsProfilePicture";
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
        const resolved = await resolveUser(claims);
        const { user } = resolved;

        await joinDefaultOrganization(user.id);

        if (needsProfilePicture(resolved))
            await importOidcProfilePicture(user.id, claims.picture);

        setTokenCookie(res, createToken(user));
        res.redirect(buildWebRedirectUrl());
    } catch (error) {
        console.error("[OIDC login] sign in failed:", error);
        res.redirect(buildWebRedirectUrl(resolveOAuthErrorCode(error)));
    }
};
