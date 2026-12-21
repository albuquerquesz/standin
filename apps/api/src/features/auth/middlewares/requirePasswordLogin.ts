import type { RequestHandler } from "express";
import { PasswordLoginDisabledError } from "@standin/contracts";
import { sendError } from "@/utils/sendError";
import { isPasswordLoginEnabled } from "../utils/isPasswordLoginEnabled";

// The password routes answer 404 when the instance turned them off.
export const requirePasswordLogin: RequestHandler = (_req, res, next) => {
    if (isPasswordLoginEnabled()) return next();

    return sendError({ res, reportError: new PasswordLoginDisabledError() });
};
