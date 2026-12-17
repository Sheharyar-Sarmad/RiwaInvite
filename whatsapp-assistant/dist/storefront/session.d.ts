export interface MenuOption {
    id: string;
    title: string;
}
export interface Menu {
    title: string;
    options: MenuOption[];
}
export declare function getSession(userId: string): {
    options: MenuOption[];
    seenAt: number;
} | undefined;
export declare function saveSession(userId: string, options?: MenuOption[]): void;
/** Option labels are numbered so that typing the number also works. */
export declare function optionLabel(option: MenuOption, index: number): string;
