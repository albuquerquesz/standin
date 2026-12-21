import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
    findOrganization: vi.fn(),
    insertMember: vi.fn(),
    publishChanged: vi.fn(),
}));

vi.mock("../../findById", () => ({
    findOrganizationById: mocks.findOrganization,
}));
vi.mock("../repository", () => ({
    OrganizationMemberRepository: { insertMember: mocks.insertMember },
}));
vi.mock("../membersChangedEvents", () => ({
    publishOrganizationMembersChanged: mocks.publishChanged,
}));

import { ensureOrganizationMember } from "../ensure";

describe("ensureOrganizationMember", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mocks.findOrganization.mockResolvedValue({ id: "o1" });
        mocks.insertMember.mockResolvedValue(true);
    });

    it("adds the person and tells the organization", async () => {
        await expect(ensureOrganizationMember("u1", "o1")).resolves.toBe(true);

        expect(mocks.insertMember).toHaveBeenCalledWith("u1", "o1");
        expect(mocks.publishChanged).toHaveBeenCalledWith({
            organizationId: "o1",
        });
    });

    it("leaves an existing member as they are", async () => {
        mocks.insertMember.mockResolvedValue(false);

        await expect(ensureOrganizationMember("u1", "o1")).resolves.toBe(false);

        expect(mocks.publishChanged).not.toHaveBeenCalled();
    });

    it("adds nothing to a missing organization", async () => {
        mocks.findOrganization.mockResolvedValue(null);

        await expect(ensureOrganizationMember("u1", "gone")).resolves.toBe(
            false
        );

        expect(mocks.insertMember).not.toHaveBeenCalled();
    });
});
