const demoOutfits: Readonly<Record<string, string>> = {
  "/assets/moon.jpg": "/images/outfits/moon-traveler.png",
  "/assets/forest.jpg": "/images/outfits/forest-traveler.png",
};

export function outfitArtUrl(path: string | null, apiOrigin: string) {
  if (!path) return null;
  if (Object.hasOwn(demoOutfits, path)) return demoOutfits[path];
  return new URL(path, apiOrigin).href;
}
