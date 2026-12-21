import { AllergenSettings } from './admin-products.service';

export function emptyAllergens(): AllergenSettings {
  return {
    allergenOverride: false,
    overrideAllergens: [],
    allergenNoteEn: null,
    allergenNoteHe: null,
  };
}

// Trims the note; it must be given in both languages or not at all.
export function normalizeAllergens(settings: AllergenSettings): AllergenSettings | null {
  const allergenNoteEn = settings.allergenNoteEn?.trim() || null;
  const allergenNoteHe = settings.allergenNoteHe?.trim() || null;
  if (!allergenNoteEn !== !allergenNoteHe) {
    return null;
  }
  return { ...settings, allergenNoteEn, allergenNoteHe };
}
