/**
 * The url of a profile photo when it is plain https on the default port and
 * carries no credentials, otherwise null.
 */
export const parsePictureUrl = (value: string, base?: string): URL | null => {
    try {
        const url = new URL(value, base);
        const isAllowed =
            url.protocol === "https:" &&
            url.port === "" &&
            url.username === "" &&
            url.password === "";

        return isAllowed ? url : null;
    } catch {
        return null;
    }
};
