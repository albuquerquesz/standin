import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
    OAuthExchangeFailedError,
    OAuthStateInvalidError,
    OidcEmailUnverifiedError,
} from "@standin/contracts";

const mocks = vi.hoisted(() => ({
    getAuthUrl: vi.fn(),
    exchangeCode: vi.fn(),
    verifyIdToken: vi.fn(),
    resolveUser: vi.fn(),
    ensureMember: vi.fn(),
    importPhoto: vi.fn(),
    createToken: vi.fn(() => "jwt"),
}));

// The real provider decides if the login is on from the environment. Only
// its calls to the provider are replaced.
vi.mock("@standin/infra", async (importOriginal) => {
    const actual = await importOriginal<typeof import("@standin/infra")>();
    return {
        ...actual,
        OidcProvider: {
            ...actual.OidcProvider,
            getAuthUrl: mocks.getAuthUrl,
            exchangeCode: mocks.exchangeCode,
            verifyIdToken: mocks.verifyIdToken,
        },
    };
});
vi.mock("@standin/core", () => ({
    OrganizationMemberService: { ensure: mocks.ensureMember },
}));
vi.mock("../../services/resolveUser", () => ({
    resolveUser: mocks.resolveUser,
}));
vi.mock("../../utils/importOidcProfilePicture", () => ({
    importOidcProfilePicture: mocks.importPhoto,
}));
vi.mock("../../../services/createToken", () => ({
    createToken: mocks.createToken,
}));

import { callback } from "../callback";
import { start } from "../start";

const ENV = {
    OIDC_ISSUER: "https://id.example.com/api/auth",
    OIDC_CLIENT_ID: "standin",
    OIDC_CLIENT_SECRET: "secret",
    OIDC_CALLBACK_URL: "http://localhost:3001/auth/oidc/callback",
    OIDC_DEFAULT_ORGANIZATION_ID: "org-1",
    FRONTEND_URL: "http://localhost:5173",
};
const WEB = "http://localhost:5173/";

const buildRes = () => {
    const res: any = {};
    res.status = vi.fn(() => res);
    res.json = vi.fn(() => res);
    res.redirect = vi.fn(() => res);
    res.cookie = vi.fn(() => res);
    res.clearCookie = vi.fn(() => res);
    return res;
};

const buildReq = (
    query: Record<string, unknown>,
    cookie = "state-1.verifier-1.nonce-1"
) =>
    ({
        query,
        cookies: cookie ? { oauth_oidc: cookie } : {},
    }) as any;

const claims = {
    sub: "sub-1",
    email: "ana@example.com",
    emailVerified: true,
    name: "Ana",
    picture: "https://cdn.example.com/ana.png",
};

const runCallback = async (query = { code: "c", state: "state-1" }) => {
    const res = buildRes();
    await callback(buildReq(query), res, vi.fn());
    return res;
};

const tokenCookieSet = (res: any) =>
    res.cookie.mock.calls.some(([name]: [string]) => name === "token");

describe("OIDC auth controllers", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        vi.spyOn(console, "error").mockImplementation(() => {});
        for (const [name, value] of Object.entries(ENV)) {
            vi.stubEnv(name, value);
        }
        mocks.getAuthUrl.mockResolvedValue("https://id.example.com/authorize");
        mocks.exchangeCode.mockResolvedValue("id-token");
        mocks.verifyIdToken.mockResolvedValue(claims);
        mocks.resolveUser.mockResolvedValue({
            user: { id: "u1", profilePictureUrl: null },
            outcome: "created",
        });
        mocks.ensureMember.mockResolvedValue(true);
        mocks.importPhoto.mockResolvedValue(true);
    });

    afterEach(() => vi.unstubAllEnvs());

    describe("start", () => {
        it("keeps state, verifier and nonce in a cookie and redirects", async () => {
            const res = buildRes();

            await start({} as any, res, vi.fn());

            const [name, value, options] = res.cookie.mock.calls[0];
            const [state, verifier, nonce] = value.split(".");
            expect(name).toBe("oauth_oidc");
            expect(options).toMatchObject({ httpOnly: true });
            expect(mocks.getAuthUrl).toHaveBeenCalledWith({
                state,
                verifier,
                nonce,
            });
            expect(res.redirect).toHaveBeenCalledWith(
                "https://id.example.com/authorize"
            );
        });

        it("answers 404 when the login is off", async () => {
            vi.stubEnv("OIDC_ISSUER", "");
            const res = buildRes();

            await start({} as any, res, vi.fn());

            expect(res.status).toHaveBeenCalledWith(404);
            expect(res.cookie).not.toHaveBeenCalled();
        });

        it("goes back to the web when the provider cannot be reached", async () => {
            mocks.getAuthUrl.mockRejectedValue(new OAuthExchangeFailedError());
            const res = buildRes();

            await start({} as any, res, vi.fn());

            expect(res.cookie).not.toHaveBeenCalled();
            expect(res.redirect).toHaveBeenCalledWith(
                `${WEB}?error=oauth_exchange_failed`
            );
        });
    });

    describe("callback", () => {
        it("signs in, joins the organization, imports the photo and goes to the web", async () => {
            const res = await runCallback();

            expect(mocks.exchangeCode).toHaveBeenCalledWith({
                code: "c",
                verifier: "verifier-1",
            });
            expect(mocks.verifyIdToken).toHaveBeenCalledWith({
                idToken: "id-token",
                nonce: "nonce-1",
            });
            expect(mocks.ensureMember).toHaveBeenCalledWith("u1", "org-1");
            expect(mocks.importPhoto).toHaveBeenCalledWith(
                "u1",
                claims.picture
            );
            expect(res.cookie).toHaveBeenCalledWith(
                "token",
                "jwt",
                expect.objectContaining({ httpOnly: true })
            );
            expect(res.redirect).toHaveBeenCalledWith(WEB);
        });

        it("joins nothing without a default organization", async () => {
            vi.stubEnv("OIDC_DEFAULT_ORGANIZATION_ID", "");

            const res = await runCallback();

            expect(mocks.ensureMember).not.toHaveBeenCalled();
            expect(res.redirect).toHaveBeenCalledWith(WEB);
        });

        it("signs in even when joining the organization fails", async () => {
            mocks.ensureMember.mockRejectedValue(new Error("db down"));

            const res = await runCallback();

            expect(tokenCookieSet(res)).toBe(true);
            expect(res.redirect).toHaveBeenCalledWith(WEB);
        });

        it("keeps the photo of a person who was already linked", async () => {
            mocks.resolveUser.mockResolvedValue({
                user: { id: "u1", profilePictureUrl: null },
                outcome: "existing",
            });

            await runCallback();

            expect(mocks.importPhoto).not.toHaveBeenCalled();
            expect(mocks.ensureMember).toHaveBeenCalledWith("u1", "org-1");
        });

        it.each([
            ["a different state", { code: "c", state: "forged" }],
            ["no state", { code: "c" }],
        ])(
            "refuses %s before talking to the provider",
            async (_name, query) => {
                const res = await runCallback(query as any);

                expect(res.redirect).toHaveBeenCalledWith(
                    `${WEB}?error=oauth_state_invalid`
                );
                expect(mocks.exchangeCode).not.toHaveBeenCalled();
                expect(tokenCookieSet(res)).toBe(false);
            }
        );

        it("goes back with oauth_access_denied when the person cancels", async () => {
            const res = await runCallback({
                error: "access_denied",
                state: "state-1",
            } as any);

            expect(res.redirect).toHaveBeenCalledWith(
                `${WEB}?error=oauth_access_denied`
            );
        });

        it.each([
            [new OAuthStateInvalidError(), "oauth_state_invalid"],
            [new OAuthExchangeFailedError(), "oauth_exchange_failed"],
        ])(
            "creates nothing when the id token is refused (%o)",
            async (error, code) => {
                mocks.verifyIdToken.mockRejectedValue(error);

                const res = await runCallback();

                expect(mocks.resolveUser).not.toHaveBeenCalled();
                expect(mocks.ensureMember).not.toHaveBeenCalled();
                expect(res.redirect).toHaveBeenCalledWith(
                    `${WEB}?error=${code}`
                );
            }
        );

        it("goes back with oidc_email_unverified", async () => {
            mocks.resolveUser.mockRejectedValue(new OidcEmailUnverifiedError());

            const res = await runCallback();

            expect(res.redirect).toHaveBeenCalledWith(
                `${WEB}?error=oidc_email_unverified`
            );
            expect(tokenCookieSet(res)).toBe(false);
        });

        it("hides an unexpected failure behind the generic code", async () => {
            mocks.resolveUser.mockRejectedValue(new Error("secret detail"));

            const res = await runCallback();

            expect(res.redirect).toHaveBeenCalledWith(
                `${WEB}?error=oauth_sign_in_failed`
            );
        });

        it("answers 404 when the login is off", async () => {
            vi.stubEnv("OIDC_CLIENT_ID", "");

            const res = await runCallback();

            expect(res.status).toHaveBeenCalledWith(404);
            expect(res.redirect).not.toHaveBeenCalled();
        });
    });
});
