import { beforeEach, describe, expect, it, vi } from "vitest";
import {
    OidcEmailUnverifiedError,
    SignupClosedError,
} from "@standin/contracts";

const mocks = vi.hoisted(() => ({
    findByIdentity: vi.fn(),
    linkIdentity: vi.fn(),
    createFromIdentity: vi.fn(),
    assertSignupOpen: vi.fn(),
}));

vi.mock("@standin/core", () => ({
    UserService: {
        findByIdentity: mocks.findByIdentity,
        linkIdentity: mocks.linkIdentity,
        createFromIdentity: mocks.createFromIdentity,
    },
    GlobalSettingsService: { assertSignupOpen: mocks.assertSignupOpen },
}));

import { resolveUser } from "../resolveUser";

const claims = {
    sub: "sub-1",
    email: "ana@example.com",
    emailVerified: true,
    name: "Ana Souza",
    picture: null,
};
const identity = {
    provider: "oidc",
    providerUserId: "sub-1",
    providerLogin: "ana@example.com",
};

describe("resolveUser (OIDC)", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mocks.findByIdentity.mockResolvedValue(null);
        mocks.linkIdentity.mockResolvedValue(null);
        mocks.assertSignupOpen.mockResolvedValue(undefined);
        mocks.createFromIdentity.mockResolvedValue({
            user: { id: "new" },
            created: true,
        });
    });

    it("signs in the person already linked to the sub", async () => {
        mocks.findByIdentity.mockResolvedValue({ id: "u1" });

        await expect(resolveUser(claims)).resolves.toEqual({
            user: { id: "u1" },
            outcome: "existing",
        });
        expect(mocks.findByIdentity).toHaveBeenCalledWith(identity);
        expect(mocks.linkIdentity).not.toHaveBeenCalled();
    });

    it("links the person who has the verified e-mail", async () => {
        mocks.linkIdentity.mockResolvedValue({ id: "u2" });

        await expect(resolveUser(claims)).resolves.toEqual({
            user: { id: "u2" },
            outcome: "linked",
        });
        expect(mocks.linkIdentity).toHaveBeenCalledWith({
            identity,
            email: "ana@example.com",
        });
        expect(mocks.createFromIdentity).not.toHaveBeenCalled();
    });

    it("creates a new person with the name of the provider", async () => {
        await expect(resolveUser(claims)).resolves.toEqual({
            user: { id: "new" },
            outcome: "created",
        });
        expect(mocks.createFromIdentity).toHaveBeenCalledWith({
            identity,
            email: "ana@example.com",
            name: "Ana Souza",
        });
    });

    it("uses the e-mail before the @ when there is no name", async () => {
        await resolveUser({ ...claims, name: "  " });

        expect(mocks.createFromIdentity).toHaveBeenCalledWith(
            expect.objectContaining({ name: "ana" })
        );
    });

    it.each([
        ["an unverified e-mail", { emailVerified: false }],
        ["no e-mail", { email: null }],
    ])("never links nor creates with %s", async (_name, overrides) => {
        await expect(
            resolveUser({ ...claims, ...overrides })
        ).rejects.toBeInstanceOf(OidcEmailUnverifiedError);

        expect(mocks.linkIdentity).not.toHaveBeenCalled();
        expect(mocks.createFromIdentity).not.toHaveBeenCalled();
    });

    it("still signs in a linked account with an unverified e-mail", async () => {
        mocks.findByIdentity.mockResolvedValue({ id: "u1" });

        await expect(
            resolveUser({ ...claims, emailVerified: false })
        ).resolves.toMatchObject({ outcome: "existing" });
    });

    it("creates nobody while sign up is closed", async () => {
        mocks.assertSignupOpen.mockRejectedValue(new SignupClosedError());

        await expect(resolveUser(claims)).rejects.toBeInstanceOf(
            SignupClosedError
        );
        expect(mocks.createFromIdentity).not.toHaveBeenCalled();
    });
});
