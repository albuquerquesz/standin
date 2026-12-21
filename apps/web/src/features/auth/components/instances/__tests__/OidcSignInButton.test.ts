import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vitest";
import type { AuthProviders } from "@standin/contracts";

vi.mock("@/lib/api/url", () => ({ API_BASE_URL: "http://localhost:3001" }));
vi.mock("@/lib/axios/api", () => ({ api: { get: vi.fn() } }));

import { authProvidersQueryOptions } from "../../../queries/getAuthProviders";
import { OidcSignInButton } from "../OidcSignInButton";

const render = (
    oidc: AuthProviders["oidc"] | undefined,
    hasOptionAbove = true
) => {
    const client = new QueryClient();
    if (oidc !== undefined) {
        const providers: AuthProviders = {
            github: false,
            password: true,
            oidc,
        };
        client.setQueryData(authProvidersQueryOptions().queryKey, providers);
    }

    return renderToStaticMarkup(
        createElement(
            QueryClientProvider,
            { client },
            createElement(OidcSignInButton, { hasOptionAbove })
        )
    );
};

describe("OidcSignInButton", () => {
    it("is a link to the API start route with the label of the provider", () => {
        const html = render({ label: "Community" });

        expect(html).toContain('href="http://localhost:3001/auth/oidc"');
        expect(html).toContain("Entrar com Community");
        expect(html).toContain("ou");
    });

    it("drops the divider when it is the only way in", () => {
        const html = render({ label: "Community" }, false);

        expect(html).not.toContain(">ou<");
        expect(html).toContain("Entrar com Community");
    });

    it("renders nothing when OIDC is off", () => {
        expect(render(null)).toBe("");
    });

    it("renders nothing while the providers are not known", () => {
        expect(render(undefined)).toBe("");
    });
});
