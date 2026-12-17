export interface MenuOption {
    id: string;
    title: string;
}

export interface Menu {
    title: string;
    options: MenuOption[];
}

const SESSION_TTL_MS = 6 * 60 * 60 * 1000;
const MAX_SESSIONS = 5_000;

// In memory only: menus expire after six hours and on restart.
const sessions = new Map<string, { options: MenuOption[]; seenAt: number }>();

export function getSession(userId: string) {
    const session = sessions.get(userId);

    if (session && Date.now() - session.seenAt > SESSION_TTL_MS) {
        sessions.delete(userId);
        return undefined;
    }

    return session;
}

export function saveSession(userId: string, options?: MenuOption[]): void {
    const previous = getSession(userId)?.options ?? [];

    sessions.delete(userId);
    sessions.set(userId, { options: options ?? previous, seenAt: Date.now() });

    if (sessions.size > MAX_SESSIONS) {
        sessions.delete(sessions.keys().next().value!);
    }
}

/** Option labels are numbered so that typing the number also works. */
export function optionLabel(option: MenuOption, index: number): string {
    return `${index + 1}. ${option.title}`.slice(0, 100);
}
