import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import { env } from "../config/env.js";
import * as schema from "./schema/index.js";
class Database {
    client;
    database;
    constructor() {
        this.client = postgres(env.postgresUrl, {
            max: 5,
            idle_timeout: 20,
            connect_timeout: 10,
            prepare: false,
        });
        this.database = drizzle(this.client, { schema });
    }
    get connection() {
        return this.database;
    }
    async healthCheck() {
        try {
            await this.client `SELECT 1`;
            return true;
        }
        catch {
            return false;
        }
    }
    async disconnect() {
        await this.client.end();
    }
}
export const database = new Database();
export const db = database.connection;
//# sourceMappingURL=database.js.map