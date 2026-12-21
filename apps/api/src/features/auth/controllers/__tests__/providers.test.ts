import { afterEach, describe, expect, it, vi } from "vitest";
import { providers } from "../providers";

const buildRes = () => {
    const res: any = {};
    res.status = vi.fn(() => res);
    res.json = vi.fn(() => res);
    return res;
};

const OIDC_ENV = {
    OIDC_ISSUER: "https://id.example.com",
    OIDC_CLIENT_ID: "standin",
    OIDC_CLIENT_SECRET: "secret",
    OIDC_CALLBACK_URL: "http://localhost:3001/auth/oidc/callback",
};

const clearProviderEnv = () => {
    for (const name of [
        "GITHUB_CLIENT_ID",
        "OIDC_ISSUER",
        "OIDC_LABEL",
        "PASSWORD_LOGIN_ENABLED",
    ]) {
        vi.stubEnv(name, "");
    }
};

describe("providers", () => {
    afterEach(() => vi.unstubAllEnvs());

    it("offers only the password when nothing else is set", () => {
        clearProviderEnv();
        const res = buildRes();

        providers({} as any, res, vi.fn());

        expect(res.json).toHaveBeenCalledWith({
            github: false,
            password: true,
            oidc: null,
        });
    });

    it("offers GitHub with its variables", () => {
        clearProviderEnv();
        vi.stubEnv("GITHUB_CLIENT_ID", "Iv1.abc");
        vi.stubEnv("GITHUB_CLIENT_SECRET", "secret");
        vi.stubEnv("GITHUB_CALLBACK_URL", "http://localhost/cb");
        const res = buildRes();

        providers({} as any, res, vi.fn());

        expect(res.json).toHaveBeenCalledWith(
            expect.objectContaining({ github: true })
        );
    });

    it("offers OIDC with its label and hides the password when it is off", () => {
        clearProviderEnv();
        for (const [name, value] of Object.entries(OIDC_ENV)) {
            vi.stubEnv(name, value);
        }
        vi.stubEnv("OIDC_LABEL", "Community");
        vi.stubEnv("PASSWORD_LOGIN_ENABLED", "false");
        const res = buildRes();

        providers({} as any, res, vi.fn());

        expect(res.json).toHaveBeenCalledWith({
            github: false,
            password: false,
            oidc: { label: "Community" },
        });
    });
});
