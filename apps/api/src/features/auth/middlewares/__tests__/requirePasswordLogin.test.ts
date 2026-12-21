import { afterEach, describe, expect, it, vi } from "vitest";
import { requirePasswordLogin } from "../requirePasswordLogin";

const buildRes = () => {
    const res: any = {};
    res.status = vi.fn(() => res);
    res.json = vi.fn(() => res);
    return res;
};

describe("requirePasswordLogin", () => {
    afterEach(() => vi.unstubAllEnvs());

    it.each(["", "true", "yes"])(
        "lets the request through with %j",
        (value) => {
            vi.stubEnv("PASSWORD_LOGIN_ENABLED", value);
            const next = vi.fn();

            requirePasswordLogin({} as any, buildRes(), next);

            expect(next).toHaveBeenCalled();
        }
    );

    it("answers 404 when the variable is false", () => {
        vi.spyOn(console, "error").mockImplementation(() => {});
        vi.stubEnv("PASSWORD_LOGIN_ENABLED", "FALSE");
        const res = buildRes();
        const next = vi.fn();

        requirePasswordLogin({} as any, res, next);

        expect(next).not.toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(404);
    });
});
