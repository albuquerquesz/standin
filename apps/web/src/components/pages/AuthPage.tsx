import { useState } from "react";
import type { AuthProviders } from "@standin/contracts";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { SignUpForm } from "@/features/auth/components/forms/SignUpForm";
import { SignInForm } from "@/features/auth/components/forms/SignInForm";
import { GithubSignInButton } from "@/features/auth/components/instances/GithubSignInButton";
import { OidcSignInButton } from "@/features/auth/components/instances/OidcSignInButton";
import { useAuthProviders } from "@/features/auth/queries/getAuthProviders";
import { usePublicGlobalSettings } from "@/features/global-settings/queries/usePublicGlobalSettings";
import { useOAuthErrorToast } from "@/features/auth/hooks/useOAuthErrorToast";

type AuthMode = "sign-up" | "sign-in";

// The line under the title, which follows the ways in the instance offers.
const buildDescription = (
    isSignUp: boolean,
    hasPassword: boolean,
    providers: AuthProviders | undefined
): string => {
    if (isSignUp) return "Preencha os dados abaixo para criar sua conta.";
    if (hasPassword) return "Entre com seu e-mail e senha.";
    if (providers?.oidc) return `Entre com sua conta ${providers.oidc.label}.`;

    return "Escolha como entrar.";
};

export function AuthPage() {
    const { data: settings } = usePublicGlobalSettings();
    const { data: providers } = useAuthProviders();
    const [mode, setMode] = useState<AuthMode>("sign-up");
    // Closed sign up leaves only the login: there is nothing to fill in.
    const isSignUpClosed = settings?.allowSignup === false;
    // Until the providers answer, the form shows, as it always did.
    const hasPassword = providers?.password !== false;
    const isSignUp = mode === "sign-up" && !isSignUpClosed && hasPassword;
    const description = buildDescription(isSignUp, hasPassword, providers);

    useOAuthErrorToast();

    return (
        <div className="flex min-h-dvh w-full items-center justify-center bg-background p-6">
            <Card className="w-full max-w-sm">
                <CardHeader>
                    <CardTitle>{isSignUp ? "Criar conta" : "Entrar"}</CardTitle>
                    <CardDescription>{description}</CardDescription>
                    {isSignUpClosed && hasPassword && (
                        <p className="text-sm text-muted-foreground">
                            O cadastro está fechado nesta instalação. Para criar
                            uma conta, peça um link de convite a quem
                            administra.
                        </p>
                    )}
                </CardHeader>
                <CardContent className="flex flex-col gap-4">
                    {hasPassword &&
                        (isSignUp ? <SignUpForm /> : <SignInForm />)}
                    <OidcSignInButton hasOptionAbove={hasPassword} />
                    <GithubSignInButton />
                    {!isSignUpClosed && hasPassword && (
                        <Button
                            type="button"
                            variant="ghost"
                            onClick={() =>
                                setMode(isSignUp ? "sign-in" : "sign-up")
                            }
                        >
                            {isSignUp
                                ? "Já tenho uma conta"
                                : "Quero criar uma conta"}
                        </Button>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
