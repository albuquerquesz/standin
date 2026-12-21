import { MAX_USER_NAME_LENGTH } from "@standin/contracts";

/** The name the provider gives, or the part of the e-mail before the @. */
export const buildOidcUserName = (
    name: string | null,
    email: string
): string => {
    const trimmed = name?.trim();

    return (trimmed || email.split("@")[0]).slice(0, MAX_USER_NAME_LENGTH);
};
