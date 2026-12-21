import { OAuthProviderDisabledError } from "@standin/contracts";
import type { OidcConfig } from "../types";
import { getConfig } from "./getConfig";

/** The config, or an `OAuthProviderDisabledError` when the login is off. */
export const requireConfig = (): OidcConfig => {
    const config = getConfig();
    if (!config) throw new OAuthProviderDisabledError();

    return config;
};
