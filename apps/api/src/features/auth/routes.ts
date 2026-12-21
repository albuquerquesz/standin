import { Router } from "express";
import { RequiresAuth } from "@/middlewares/requiresAuth";
import { AuthController } from "./controllers";
import { GithubAuthController } from "./github/controllers";
import { requirePasswordLogin } from "./middlewares/requirePasswordLogin";
import { OidcAuthController } from "./oidc/controllers";

const router = Router();

// The password routes answer 404 when PASSWORD_LOGIN_ENABLED is false.
router.post("/signup", requirePasswordLogin, AuthController.signup);
router.post("/signin", requirePasswordLogin, AuthController.signin);
router.post("/signout", RequiresAuth, AuthController.signout);
// Public. The GitHub and OIDC routes answer 404 when their login is off.
router.get("/providers", AuthController.providers);
router.get("/github", GithubAuthController.start);
router.get("/github/callback", GithubAuthController.callback);
router.get("/oidc", OidcAuthController.start);
router.get("/oidc/callback", OidcAuthController.callback);
router.get("/validate", RequiresAuth, AuthController.validate);

export const authRouter = router;
