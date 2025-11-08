// Simple email/password authentication
import bcrypt from "bcryptjs";
import type { Express, RequestHandler } from "express";
import session from "express-session";
import connectPg from "connect-pg-simple";
import { storage } from "./storage";
import type { RegisterInput, LoginInput } from "@shared/schema";

export function getSession() {
  const sessionTtl = 7 * 24 * 60 * 60 * 1000; // 1 week
  const pgStore = connectPg(session);
  const DATABASE_URL = process.env.DATABASE_URL || 'postgresql://neondb_owner:npg_M1ZLHvXUIuV9@ep-spring-lake-a4iexq1q-pooler.us-east-1.aws.neon.tech/neondb?sslmode=require';
  const sessionStore = new pgStore({
    conString: DATABASE_URL,
    createTableIfMissing: false,
    ttl: sessionTtl,
    tableName: "sessions",
  });
  
  return session({
    secret: process.env.SESSION_SECRET!,
    store: sessionStore,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production' || process.env.REPL_ID !== undefined,
      sameSite: 'lax',
      maxAge: sessionTtl,
    },
  });
}

export async function setupAuth(app: Express) {
  app.set("trust proxy", 1);
  app.use(getSession());
}

export const hashPassword = async (password: string): Promise<string> => {
  return await bcrypt.hash(password, 10);
};

export const verifyPassword = async (password: string, hash: string): Promise<boolean> => {
  return await bcrypt.compare(password, hash);
};

export const isAuthenticated: RequestHandler = (req, res, next) => {
  if (req.session?.userId) {
    return next();
  }
  res.status(401).json({ message: "Unauthorized" });
};

export const isAdmin: RequestHandler = async (req, res, next) => {
  if (!req.session?.userId) {
    return res.status(401).json({ message: "Unauthorized" });
  }

  const user = await storage.getUser(req.session.userId);
  if (!user || (user.role !== 'super_admin' && user.role !== 'editor')) {
    return res.status(403).json({ message: "Forbidden: Admin access required" });
  }

  next();
};

// Type augmentation for session
declare module 'express-session' {
  interface SessionData {
    userId?: string;
  }
}
