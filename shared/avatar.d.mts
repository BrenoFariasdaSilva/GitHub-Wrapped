import type {Profile} from './stats.mjs';
export function avatarData(profile: Profile, fetcher?: typeof fetch): Promise<string>;
