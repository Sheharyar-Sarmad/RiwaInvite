import type { PostgresJsDatabase } from "drizzle-orm/postgres-js";
import * as schema from "./schema/index.js";
declare class Database {
    private readonly client;
    private readonly database;
    constructor();
    get connection(): PostgresJsDatabase<typeof schema>;
    healthCheck(): Promise<boolean>;
    disconnect(): Promise<void>;
}
export declare const database: Database;
export declare const db: PostgresJsDatabase<typeof schema>;
export {};
