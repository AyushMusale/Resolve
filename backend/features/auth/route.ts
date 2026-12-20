import { Router } from "express";
import { login, logout, me, refresh } from "./controller.js";
import { requireAdmin, requireAuth, validateLoginBody } from "./middleware.js";

const authRouter = Router();

authRouter.post("/login", validateLoginBody, login);
authRouter.post("/refresh", refresh);
authRouter.post("/logout", logout);
authRouter.get("/me", requireAuth, requireAdmin, me);

export default authRouter;
