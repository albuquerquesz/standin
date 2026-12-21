import type { RequestHandler } from "express";
import type { AuthProviders } from "@standin/contracts";
import { GithubProvider, OidcProvider } from "@standin/infra";
import { isPasswordLoginEnabled } from "../utils/isPasswordLoginEnabled";

const readOidc = (): AuthProviders["oidc"] => {
    const config = OidcProvider.getConfig();

    return config ? { label: config.label } : null;
};

// Which ways in the login page shows.
export const providers: RequestHandler = (_req, res) => {
    const body: AuthProviders = {
        github: GithubProvider.isConfigured(),
        password: isPasswordLoginEnabled(),
        oidc: readOidc(),
    };

    res.status(200).json(body);
};
