export type OidcConfig = {
    issuer: string;
    clientId: string;
    clientSecret: string;
    callbackUrl: string;
    // The name of the provider on the login button.
    label: string;
};

// The person as the id token says, after it was verified.
export type OidcClaims = {
    // The stable id of the person at the provider, which the identity stores.
    sub: string;
    email: string | null;
    emailVerified: boolean;
    name: string | null;
    picture: string | null;
};

export type OidcAttempt = {
    state: string;
    verifier: string;
    nonce: string;
};
