/** The issuer without trailing slashes, so both spellings compare equal. */
export const normalizeIssuer = (issuer: string): string =>
    issuer.replace(/\/+$/, "");
