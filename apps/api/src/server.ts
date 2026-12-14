import cors, { type CorsOptions } from "cors";
import express from "express";
import { logger } from "@repo/logger";

// import crypto from "node:crypto";
// import type { Request, Response } from "express";

import * as trpcExpress from "@trpc/server/adapters/express";
import { generateOpenApiDocument, createOpenApiExpressMiddleware } from "trpc-to-openapi";

import { serverRouter, createContext } from "@repo/trpc/server";
// import { handleRazorpayWebhook } from "@repo/services/billing";

import { env } from "./env";
import cookieParser from "cookie-parser";

export const app = express();

const normalizeOrigin = (origin: string) => origin.trim().replace(/\/$/, "");

const allowedOrigins = new Set([
  "https://nm-form-web.vercel.app",
  "http://localhost:3001",
  ...(env.FRONTEND_URL?.split(",").map(normalizeOrigin) ?? []),

]);

const allowedMethods = ["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"];

const allowedHeaders = [
  "Accept",
  "Authorization",
  "Content-Type",
  "Origin",
  "TRPC-Accept",
  "X-Requested-With",
];

const isAllowedOrigin = (origin?: string) => {
  if (!origin) return true;
  return allowedOrigins.has(normalizeOrigin(origin));
};

const corsOptions: CorsOptions = {
  origin(origin, callback) {
    if (!origin) return callback(null, true);

    if (isAllowedOrigin(origin)) {
      return callback(null, normalizeOrigin(origin));
    }

    logger.warn("CORS blocked origin", { origin });
    return callback(new Error("Not allowed by CORS"));
  },
  credentials: true,
  methods: allowedMethods,
  allowedHeaders,
  optionsSuccessStatus: 204,
};

// Handle CORS and preflight requests.
app.use((req, res, next) => {
  const origin = req.headers.origin;

  if (typeof origin === "string" && isAllowedOrigin(origin)) {
    res.header("Access-Control-Allow-Origin", normalizeOrigin(origin));
    res.header("Access-Control-Allow-Credentials", "true");
    res.header("Access-Control-Allow-Methods", allowedMethods.join(", "));
    res.header(
      "Access-Control-Allow-Headers",
      req.headers["access-control-request-headers"]?.toString() ?? allowedHeaders.join(", "),
    );
    res.vary("Origin");
  }

  if (req.method === "OPTIONS") {
    return res.sendStatus(
      isAllowedOrigin(typeof origin === "string" ? origin : undefined) ? 204 : 403,
    );
  }

  next();
});
app.use(cors(corsOptions));
app.use(cookieParser());
app.use(express.json());



app.get("/", (_req, res) => {
  return res.json({
    message: "NM Forms API is up and running...",
  });
});

app.get("/health", (_req, res) => {
  return res.json({
    message: "NM Forms API is healthy",
    healthy: true,
  });
});

// const openApiDocument = generateOpenApiDocument(serverRouter, {
//   title: "NM Forms API",
//   version: "1.0.0",
//   baseUrl: env.BASE_URL.concat("/api"),
// });

// app.get("/openapi.json", (_req, res) => {
//   return res.json(openApiDocument);
// });

// app.get("/docs", (_req, res) => {
//   return res.type("html").send(`<!doctype html>
// <html lang="en">
//   <head>
//     <meta charset="utf-8" />
//     <meta name="viewport" content="width=device-width, initial-scale=1" />
//     <title>NM Forms API Docs</title>
//   </head>
//   <body>
//     <script
//       id="api-reference"
//       data-url="/openapi.json"
//       src="https://cdn.jsdelivr.net/npm/@scalar/api-reference"
//     ></script>
//   </body>
// </html>`);
// });

app.use(
  "/api",
  createOpenApiExpressMiddleware({
    router: serverRouter,
    createContext,
  }),
);

app.use(
  "/trpc",
  trpcExpress.createExpressMiddleware({
    router: serverRouter,
    createContext,
  }),
);

// Razorpay webhook must be registered before express.json().
// app.post(
//   "/webhooks/razorpay",
//   express.raw({
//     type: "application/json",
//     limit: "1mb",
//   }),
//   async (req: Request, res: Response) => {
//     const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
//     const signature = req.header("x-razorpay-signature");
//     const eventId = req.header("x-razorpay-event-id");

//     if (!webhookSecret) {
//       logger.error("Razorpay webhook secret is not configured");
//       return res.status(500).json({
//         message: "Webhook is not configured",
//       });
//     }

//     if (!signature || !eventId || !Buffer.isBuffer(req.body)) {
//       return res.status(400).json({
//         message: "Invalid webhook request",
//       });
//     }

//     const expected = crypto.createHmac("sha256", webhookSecret).update(req.body).digest();

//     let received: Buffer;

//     try {
//       received = Buffer.from(signature, "hex");
//     } catch {
//       return res.status(400).json({
//         message: "Invalid signature format",
//       });
//     }

//     if (
//       !/^[a-f0-9]{64}$/i.test(signature) ||
//       expected.length !== received.length ||
//       !crypto.timingSafeEqual(expected, received)
//     ) {
//       return res.status(401).json({
//         message: "Invalid webhook signature",
//       });
//     }

//     let event: unknown;

//     try {
//       event = JSON.parse(req.body.toString("utf8"));
//     } catch {
//       return res.status(400).json({
//         message: "Invalid webhook JSON",
//       });
//     }

//     try {
//       await handleRazorpayWebhook({ eventId, event });

//       return res.status(200).json({ received: true });
//     } catch (error) {
//       logger.error("Failed to process Razorpay webhook", { error });

//       return res.status(500).json({
//         message: "Webhook processing failed",
//       });
//     }
//   },
// );

export default app;
