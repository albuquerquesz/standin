import { LogInIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuthProviders } from "../../queries/getAuthProviders";
import { buildOidcStartUrl } from "../../lib/buildOidcStartUrl";

type OidcSignInButtonProps = {
    // Whether something is shown above it, which needs the "ou" line.
    hasOptionAbove: boolean;
};

// A link, not a mutation: the browser leaves for the API, then for the
// provider, and comes back already signed in.
export function OidcSignInButton({ hasOptionAbove }: OidcSignInButtonProps) {
    const { data } = useAuthProviders();

    if (!data?.oidc) return null;

    return (
        <div className="flex flex-col gap-4">
            {hasOptionAbove && (
                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                    <span className="h-px flex-1 bg-border" />
                    ou
                    <span className="h-px flex-1 bg-border" />
                </div>
            )}
            <Button
                variant={hasOptionAbove ? "outline" : "default"}
                size="lg"
                icon={LogInIcon}
                render={<a href={buildOidcStartUrl()} />}
            >
                Entrar com {data.oidc.label}
            </Button>
        </div>
    );
}
