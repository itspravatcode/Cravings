import { create } from 'zustand';
import { API_ORIGIN } from './api';

/** The link people share. Opens the app if installed, otherwise a page on our server explaining how to get it. */
export function inviteLink(code: string) {
  return `${API_ORIGIN}/join/${code}`;
}

/** The code in https://<server>/join/CODE or cravings://join/CODE, or null for any other link. */
export function inviteCodeFrom(url: string): string | null {
  return /(?:^|\/)join\/([A-Za-z0-9]{6,12})\/?(?:[?#].*)?$/.exec(url)?.[1].toUpperCase() ?? null;
}

/** An invite opened before signing in, kept until the person has an account and can join. */
export const usePendingInvite = create<{ code: string | null }>(() => ({ code: null }));
