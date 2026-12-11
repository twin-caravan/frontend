import type { RegistrationResult } from "../screens/ListingRegistrationScreen";
import type { StoryDraft } from "../types/marketplace";

type DraftSession = Omit<RegistrationResult, "listing"> & {
  draft?: StoryDraft;
  intro?: string;
  includeSellerStory?: boolean;
};

const storageKey = (id: string) => `caravan:draft:${id}`;

export function loadDraftSession(id: string): DraftSession | null {
  try {
    const value = sessionStorage.getItem(storageKey(id));
    return value ? JSON.parse(value) : null;
  } catch {
    return null;
  }
}

export function saveDraftSession(id: string, value: DraftSession) {
  try {
    sessionStorage.setItem(storageKey(id), JSON.stringify(value));
  } catch {
    // The server draft remains available when browser storage is disabled.
  }
}

export function clearDraftSession(id: string) {
  try {
    sessionStorage.removeItem(storageKey(id));
  } catch {
    // Browser storage may be disabled.
  }
}
