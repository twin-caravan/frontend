const demoOutfits: Readonly<Record<string, string>> = {
  "/assets/moon.jpg": "/assets/demo-moon-traveler.png",
  "/assets/forest.jpg": "/assets/demo-forest-traveler.png",
};

export function outfitArtUrl(path: string | null, apiOrigin: string) {
  if (!path) return null;
  if (Object.hasOwn(demoOutfits, path))
    return new URL(demoOutfits[path], apiOrigin).href;
  return new URL(path, apiOrigin).href;
}
