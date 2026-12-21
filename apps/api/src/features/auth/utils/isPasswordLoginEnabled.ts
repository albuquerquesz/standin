import { PASSWORD_LOGIN_ENABLED_ENV_VAR } from "../consts/env";

/**
 * Whether sign up and sign in with an e-mail and a password are on. Only the
 * value `false` turns them off, so an instance that never set the variable
 * keeps working as before. It is read at call time.
 */
export const isPasswordLoginEnabled = (): boolean =>
    process.env[PASSWORD_LOGIN_ENABLED_ENV_VAR]?.trim().toLowerCase() !==
    "false";
