import type { EncryptedAuthRecord, WhatsAppAuthRepository } from "./auth.types.js";
declare class NeonWhatsAppAuthRepository implements WhatsAppAuthRepository {
    get(recordType: string, recordId: string): Promise<EncryptedAuthRecord | null>;
    set(recordType: string, recordId: string, record: EncryptedAuthRecord): Promise<void>;
    delete(recordType: string, recordId: string): Promise<void>;
}
export declare const whatsappAuthRepository: NeonWhatsAppAuthRepository;
export {};
