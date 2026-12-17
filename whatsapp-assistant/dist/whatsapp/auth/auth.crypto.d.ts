import type { EncryptedAuthRecord } from "./auth.types.js";
export declare function encryptAuthValue(value: unknown): EncryptedAuthRecord;
export declare function decryptAuthValue<T>(record: EncryptedAuthRecord): T;
