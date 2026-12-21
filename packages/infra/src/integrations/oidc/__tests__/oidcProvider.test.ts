import {
    afterEach,
    beforeAll,
    beforeEach,
    describe,
    expect,
    it,
    vi,
} from "vitest";
import { exportJWK, generateKeyPair, SignJWT } from "jose";
import type { CryptoKey, JWK } from "jose";
import {
    OAuthExchangeFailedError,
    OAuthProviderDisabledError,
    OAuthStateInvalidError,
} from "@standin/contracts";
import { OidcProvider } from "..";

const ISSUER = "https://id.example.com/api/auth";
const CLIENT_ID = "standin";
const DISCOVERY = {
    issuer: ISSUER,
    authorization_endpoint: `${ISSUER}/oauth2/authorize`,
    token_endpoint: `${ISSUER}/oauth2/token`,
    jwks_uri: `${ISSUER}/jwks`,
};

const ENV = {
    OIDC_ISSUER: ISSUER,
    OIDC_CLIENT_ID: CLIENT_ID,
    OIDC_CLIENT_SECRET: "s3cret",
    OIDC_CALLBACK_URL: "https://office.example.com/api/auth/oidc/callback",
    OIDC_LABEL: "Community",
};

let signingKey: CryptoKey;
let publicJwk: JWK;
let otherKey: CryptoKey;

type TokenOverrides = {
    issuer?: string;
    audience?: string;
    expiresAt?: number;
    key?: CryptoKey;
    claims?: Record<string, unknown>;
};

const signIdToken = ({
    issuer = ISSUER,
    audience = CLIENT_ID,
    expiresAt = Math.floor(Date.now() / 1000) + 300,
    key = signingKey,
    claims = {},
}: TokenOverrides = {}) =>
    new SignJWT({
        nonce: "nonce-1",
        email: "ana@example.com",
        email_verified: true,
        name: "Ana",
        picture: "https://cdn.example.com/ana.png",
        ...claims,
    })
        .setProtectedHeader({ alg: "EdDSA", kid: "k1" })
        .setSubject("user-1")
        .setIssuer(issuer)
        .setAudience(audience)
        .setIssuedAt()
        .setExpirationTime(expiresAt)
        .sign(key);

const json = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), {
        status,
        headers: { "content-type": "application/json" },
    });

const fetchMock = vi.fn();

const answerProvider = (tokenBody: unknown = {}) => {
    fetchMock.mockImplementation(async (input: string | URL) => {
        const url = input.toString();
        if (url === `${ISSUER}/.well-known/openid-configuration`) {
            return json(DISCOVERY);
        }
        if (url === DISCOVERY.jwks_uri) {
            return json({ keys: [{ ...publicJwk, kid: "k1", alg: "EdDSA" }] });
        }
        if (url === DISCOVERY.token_endpoint) return json(tokenBody);
        return json({}, 404);
    });
};

describe("OidcProvider", () => {
    beforeAll(async () => {
        const pair = await generateKeyPair("EdDSA", { extractable: true });
        signingKey = pair.privateKey;
        publicJwk = await exportJWK(pair.publicKey);
        otherKey = (await generateKeyPair("EdDSA")).privateKey;
    });

    beforeEach(() => {
        OidcProvider.clearCache();
        vi.spyOn(console, "error").mockImplementation(() => {});
        vi.stubGlobal("fetch", fetchMock);
        for (const [name, value] of Object.entries(ENV)) {
            vi.stubEnv(name, value);
        }
        answerProvider();
    });

    afterEach(() => {
        vi.unstubAllEnvs();
        vi.unstubAllGlobals();
        fetchMock.mockReset();
    });

    describe("config", () => {
        it("is on with the four variables and keeps the label", () => {
            expect(OidcProvider.getConfig()).toMatchObject({
                issuer: ISSUER,
                label: "Community",
            });
        });

        it("is off when one of them is missing", () => {
            vi.stubEnv("OIDC_CLIENT_SECRET", "");

            expect(OidcProvider.isConfigured()).toBe(false);
        });

        it("names the button OpenID without a label", () => {
            vi.stubEnv("OIDC_LABEL", "");

            expect(OidcProvider.getConfig()?.label).toBe("OpenID");
        });
    });

    describe("getAuthUrl", () => {
        it("asks for a code with PKCE, the nonce and the openid scope", async () => {
            const url = new URL(
                await OidcProvider.getAuthUrl({
                    state: "state-1",
                    verifier: "verifier-1",
                    nonce: "nonce-1",
                })
            );

            expect(`${url.origin}${url.pathname}`).toBe(
                DISCOVERY.authorization_endpoint
            );
            expect(Object.fromEntries(url.searchParams)).toMatchObject({
                response_type: "code",
                client_id: CLIENT_ID,
                redirect_uri: ENV.OIDC_CALLBACK_URL,
                scope: "openid email profile",
                state: "state-1",
                nonce: "nonce-1",
                code_challenge_method: "S256",
            });
        });

        it("refuses when the login is off", async () => {
            vi.stubEnv("OIDC_ISSUER", "");

            await expect(
                OidcProvider.getAuthUrl({
                    state: "s",
                    verifier: "v",
                    nonce: "n",
                })
            ).rejects.toBeInstanceOf(OAuthProviderDisabledError);
        });

        it("refuses a discovery document of another issuer", async () => {
            fetchMock.mockResolvedValue(
                json({ ...DISCOVERY, issuer: "https://evil.example.com" })
            );

            await expect(OidcProvider.discover()).rejects.toBeInstanceOf(
                OAuthExchangeFailedError
            );
        });

        it("reads the discovery once", async () => {
            await OidcProvider.discover();
            await OidcProvider.discover();

            expect(fetchMock).toHaveBeenCalledTimes(1);
        });
    });

    describe("exchangeCode", () => {
        it("sends the code and the verifier with client_secret_basic", async () => {
            answerProvider({ id_token: "token-1" });

            const idToken = await OidcProvider.exchangeCode({
                code: "code-1",
                verifier: "verifier-1",
            });

            expect(idToken).toBe("token-1");
            const [, init] =
                fetchMock.mock.calls.find(
                    ([url]) => url === DISCOVERY.token_endpoint
                ) ?? [];
            expect(init.headers.Authorization).toBe(
                `Basic ${Buffer.from(`${CLIENT_ID}:s3cret`).toString("base64")}`
            );
            expect(Object.fromEntries(init.body)).toEqual({
                grant_type: "authorization_code",
                code: "code-1",
                redirect_uri: ENV.OIDC_CALLBACK_URL,
                code_verifier: "verifier-1",
            });
        });

        it("fails without an id token", async () => {
            answerProvider({ access_token: "only" });

            await expect(
                OidcProvider.exchangeCode({ code: "c", verifier: "v" })
            ).rejects.toBeInstanceOf(OAuthExchangeFailedError);
        });
    });

    describe("verifyIdToken", () => {
        it("gives the claims of a valid token", async () => {
            const idToken = await signIdToken();

            await expect(
                OidcProvider.verifyIdToken({ idToken, nonce: "nonce-1" })
            ).resolves.toEqual({
                sub: "user-1",
                email: "ana@example.com",
                emailVerified: true,
                name: "Ana",
                picture: "https://cdn.example.com/ana.png",
            });
        });

        it("reads a missing email_verified as false", async () => {
            const idToken = await signIdToken({
                claims: { email_verified: undefined },
            });

            const claims = await OidcProvider.verifyIdToken({
                idToken,
                nonce: "nonce-1",
            });

            expect(claims.emailVerified).toBe(false);
        });

        it('takes email_verified sent as the text "true"', async () => {
            const idToken = await signIdToken({
                claims: { email_verified: "true" },
            });

            const claims = await OidcProvider.verifyIdToken({
                idToken,
                nonce: "nonce-1",
            });

            expect(claims.emailVerified).toBe(true);
        });

        it("refuses another nonce as an invalid state", async () => {
            const idToken = await signIdToken();

            await expect(
                OidcProvider.verifyIdToken({ idToken, nonce: "nonce-2" })
            ).rejects.toBeInstanceOf(OAuthStateInvalidError);
        });

        // The overrides are built per case: the keys only exist after beforeAll.
        it.each([
            ["another audience", (): TokenOverrides => ({ audience: "other" })],
            [
                "another issuer",
                (): TokenOverrides => ({ issuer: "https://evil.example.com" }),
            ],
            [
                "an expired token",
                (): TokenOverrides => ({
                    expiresAt: Math.floor(Date.now() / 1000) - 3600,
                }),
            ],
            ["another key", (): TokenOverrides => ({ key: otherKey })],
        ])("refuses %s", async (_name, buildOverrides) => {
            const idToken = await signIdToken(buildOverrides());

            await expect(
                OidcProvider.verifyIdToken({ idToken, nonce: "nonce-1" })
            ).rejects.toBeInstanceOf(OAuthExchangeFailedError);
        });

        it("refuses text that is not a token", async () => {
            await expect(
                OidcProvider.verifyIdToken({
                    idToken: "not-a-jwt",
                    nonce: "nonce-1",
                })
            ).rejects.toBeInstanceOf(OAuthExchangeFailedError);
        });
    });

    describe("downloadAvatar", () => {
        it("never fetches a photo that is not https", async () => {
            await expect(
                OidcProvider.downloadAvatar("http://cdn.example.com/a.png")
            ).resolves.toBeNull();
            expect(fetchMock).not.toHaveBeenCalled();
        });

        it("gives the bytes of an https photo", async () => {
            fetchMock.mockResolvedValue(new Response(Buffer.from("png")));

            const bytes = await OidcProvider.downloadAvatar(
                "https://cdn.example.com/a.png"
            );

            expect(bytes?.toString()).toBe("png");
        });
    });
});
