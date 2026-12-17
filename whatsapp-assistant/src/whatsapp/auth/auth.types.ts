import type {
    AuthenticationCreds,
    AuthenticationState,
    SignalDataSet,
    SignalDataTypeMap,
} from "@whiskeysockets/baileys";

export interface EncryptedAuthRecord {
    ciphertext: string;
    iv: string;
    authTag: string;
}

export interface WhatsAppAuthRepository {
    get(
        recordType: string,
        recordId: string,
    ): Promise<EncryptedAuthRecord | null>;

    set(
        recordType: string,
        recordId: string,
        record: EncryptedAuthRecord,
    ): Promise<void>;

    delete(
        recordType: string,
        recordId: string,
    ): Promise<void>;
}

export interface WhatsAppAuthSession {
    state: AuthenticationState;
    saveCreds: () => Promise<void>;
}

export type WhatsAppCredentials = AuthenticationCreds;
export type WhatsAppSignalData = SignalDataTypeMap;
export type WhatsAppSignalDataSet = SignalDataSet;