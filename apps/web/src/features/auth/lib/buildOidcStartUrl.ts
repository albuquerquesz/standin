import { API_BASE_URL } from "@/lib/api/url";
import { resolveFileUrl } from "@/lib/api/assetUrl";

const OIDC_START_PATH = "/auth/oidc";

// A plain link to the API, which sends the browser to the OpenID Connect
// provider. It follows the same API base as the GitHub link.
export const buildOidcStartUrl = (apiBaseUrl: string = API_BASE_URL): string =>
    resolveFileUrl(OIDC_START_PATH, apiBaseUrl);
