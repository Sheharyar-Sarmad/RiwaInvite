import { database } from "./database.js";
async function testDatabaseConnection() {
    try {
        const connected = await database.healthCheck();
        if (!connected) {
            throw new Error("PostgreSQL connection failed.");
        }
        console.log("PostgreSQL connected successfully!");
    }
    catch (error) {
        console.error("Database connection error:", error);
        process.exitCode = 1;
    }
    finally {
        await database.disconnect();
    }
}
await testDatabaseConnection();
//# sourceMappingURL=test-connection.js.map