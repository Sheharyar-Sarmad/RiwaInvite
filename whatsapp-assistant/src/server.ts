
import "dotenv/config";

import express, { type Express } from "express";
import morgan from "morgan";

import healthRoutes from "./api/routes/health.routes.js";
import assistantRoutes from "./api/routes/assistant.routes.js";
import whatsappRoutes from "./api/routes/whatsapp.routes.js";

import { errorHandler } from "./api/middlewares/error.middleware.js";
import { env } from "./config/env.js";

import { embeddingModel } from "./ai/models/embedding.model.js";

import {
    whatsappConnectionManager,
} from "./whatsapp/connection/connection.manager.js";

const app: Express = express();

const PORT = Number(env.port) || 7000;

// Global middleware
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(morgan("dev"));

// Root endpoint
app.get("/", (_req, res) => {
    res.status(200).json({
        success: true,
        service: "RiwaInvite WhatsApp Assistant",
        version: "1.0.0",
        message: "WhatsApp Assistant API is running.",
    });
});

// API routes
app.use("/api/v1/health", healthRoutes);
app.use("/api/v1/assistant", assistantRoutes);
app.use("/api/v1/whatsapp", whatsappRoutes);

// 404 handler
app.use((_req, res) => {
    res.status(404).json({
        success: false,
        message: "Route not found.",
    });
});

// Centralized error handler
app.use(errorHandler);

// Graceful shutdown
let isShuttingDown = false;

const shutdown = (signal: string) => {
    if (isShuttingDown) return;

    isShuttingDown = true;

    console.log(`${signal} received. Closing services...`);

    void whatsappConnectionManager.stop();

    server.close((error) => {
        if (error) {
            console.error(
                "Error during server shutdown:",
                error,
            );

            process.exitCode = 1;
            return;
        }

        console.log("HTTP server closed successfully.");
    });
};

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

// Application startup
const server = await startServer();

async function startServer() {
    console.log("[Startup] Initializing embedding model...");

    const startedAt = Date.now();

    await embeddingModel.warmup();

    console.log(
        `[Startup] Embedding model ready in ${Date.now() - startedAt}ms.`,
    );

    const httpServer = app.listen(PORT, "0.0.0.0", () => {
        console.log(
            `RiwaInvite WhatsApp Assistant running on port ${PORT}`,
        );

        // Automatically initialize WhatsApp on application startup.
        void whatsappConnectionManager.start().catch(
            (error: unknown) => {
                console.error(
                    "[WhatsApp] Startup initialization failed:",
                    error,
                );
            },
        );
    });

    return httpServer;
}

export { app };
