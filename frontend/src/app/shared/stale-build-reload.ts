import { NavigationError } from '@angular/router';

// Shared with the inline loader script in index.html, which uses the same key and limits.
const RELOADS_KEY = 'stale-build-reloads';
const MAX_RELOADS = 3;
const WINDOW_MS = 60_000;

const CHUNK_LOAD_FAILURE = /dynamically imported module|Importing a module script failed/i;

/**
 * During a deploy, a lazy route's file can be requested from the previous build, which does not
 * have it. Reloading at the target URL picks up the new build.
 */
export function reloadOnStaleChunk(navigationError: NavigationError): void {
  const message = navigationError.error instanceof Error ? navigationError.error.message : '';
  if (!CHUNK_LOAD_FAILURE.test(message)) {
    return;
  }

  const now = Date.now();
  const recent = readRecentReloads(now);
  if (recent.length >= MAX_RELOADS) {
    return;
  }

  sessionStorage.setItem(RELOADS_KEY, JSON.stringify([...recent, now]));
  location.assign(navigationError.url);
}

function readRecentReloads(now: number): number[] {
  try {
    const stored: unknown = JSON.parse(sessionStorage.getItem(RELOADS_KEY) ?? '[]');
    return Array.isArray(stored)
      ? stored.filter((time): time is number => typeof time === 'number' && now - time < WINDOW_MS)
      : [];
  } catch {
    return [];
  }
}
