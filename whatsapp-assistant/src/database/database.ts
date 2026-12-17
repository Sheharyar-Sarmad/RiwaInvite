import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";

import { env } from "../config/env.js";
import * as schema from "./schema/index.js";

class Database {
    private readonly client: ReturnType<typeof postgres>;
    private readonly database: PostgresJsDatabase<typeof schema>;

    constructor() {
        this.client = postgres(env.postgresUrl, {
            max: 5,
            idle_timeout: 20,
            connect_timeout: 10,
            prepare: false,
        });

        this.database = drizzle(this.client, { schema });
    }

    get connection(): PostgresJsDatabase<typeof schema> {
        return this.database;
    }

    async healthCheck(): Promise<boolean> {
        try {
            await this.client`SELECT 1`;
            return true;
        } catch {
            return false;
        }
    }

    async disconnect(): Promise<void> {
        await this.client.end();
    }
}

export const database = new Database();

export const db = database.connection;
