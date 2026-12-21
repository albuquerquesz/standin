/**
 * The `Authorization` header of `client_secret_basic` (RFC 6749, 2.3.1): both
 * values are form encoded before they are joined.
 */
export const buildClientAuthorization = (
    clientId: string,
    clientSecret: string
): string => {
    const pair = `${encodeURIComponent(clientId)}:${encodeURIComponent(clientSecret)}`;

    return `Basic ${Buffer.from(pair).toString("base64")}`;
};
