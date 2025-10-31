"server-only";
import { createMiddleware } from "hono/factory";
// import { auth } from "../auth"; // Comment out old auth import
import { HTTPException } from "hono/http-exception";

type Env = {
  Variables: {
    user: {
      id: string;
      email: string;
      name: string;
      emailVerified: boolean;
      createdAt: Date;
      updatedAt: Date;
    };
  };
};

export const getAuthUser = createMiddleware<Env>(async (c, next) => {
  // Temporarily disable authentication for development
  c.set("user", {
    id: "dev-user-id", // Placeholder ID
    email: "dev@example.com",
    name: "Dev User",
    emailVerified: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  });
    await next();

  // try {
  //   const session = await auth.api.getSession({
  //     headers: c.req.raw.headers,
  //   });
  //   if (!session) {
  //     throw new HTTPException(401, { message: "unauthorized" });
  //   }
  //   c.set("user", session.user);
  //   await next();
  // } catch (error) {
  //   console.log(error);
  //   throw new HTTPException(401, { message: "unauthorized" });
  // }
});
