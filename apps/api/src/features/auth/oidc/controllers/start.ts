import type { RequestHandler } from "express";
import { OAuthProviderDisabledError } from "@standin/contracts";
import { OidcProvider } from "@standin/infra";
import { buildWebRedirectUrl } from "@/lib/oauth/buildWebRedirectUrl";
import { resolveOAuthErrorCode } from "@/lib/oauth/resolveOAuthErrorCode";
import { sendError } from "@/utils/sendError";
import {
    createOidcAttempt,
    writeOidcStateCookie,
} from "../utils/oauthStateCookie";

export const start: RequestHandler = async (_req, res) => {
    if (!OidcProvider.isConfigured()) {
        return sendError({
            res,
            reportError: new OAuthProviderDisabledError(),
        });
    }

    try {
        const attempt = createOidcAttempt();
        // Built first: a provider that cannot be reached leaves no cookie.
        const authUrl = await OidcProvider.getAuthUrl(attempt);

        writeOidcStateCookie(res, attempt);
        res.redirect(authUrl);
    } catch (error) {
        console.error("[OIDC login] start failed:", error);
        res.redirect(buildWebRedirectUrl(resolveOAuthErrorCode(error)));
    }
};
