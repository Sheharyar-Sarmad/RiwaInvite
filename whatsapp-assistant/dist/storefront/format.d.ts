export declare const PASSWORD_POLICY: string;
export declare function isPasswordRecoveryQuestion(message: string): boolean;
/** Formats a database numeric value as PKR without converting or rounding it. */
export declare function formatPkr(value: unknown): string;
/** Last line of defence for model-written and knowledge-base text. */
export declare function enforcePkr(text: string): string;
export declare function toHttpUrl(value: unknown): string | null;
