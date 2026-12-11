import { Router, type RequestHandler } from "express";
import type { AuthService } from "../../services/authService";
import { currentUserId } from "../middleware/authenticate";
import { loginSchema, registerSchema } from "../validation/authSchemas";
import { validate } from "../validation/validate";

export function authRoutes(auth: AuthService, requireAuth: RequestHandler): Router {
  const router = Router();

  router.post("/register", async (req, res) => {
    const result = await auth.register(validate(registerSchema, req.body));
    res.status(201).json(result);
  });

  router.post("/login", async (req, res) => {
    res.json(await auth.login(validate(loginSchema, req.body)));
  });

  router.get("/me", requireAuth, (req, res) => {
    res.json({ user: auth.getUser(currentUserId(req)) });
  });

  return router;
}
