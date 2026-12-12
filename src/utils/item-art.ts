const illustratedItems: Readonly<Record<string, string>> = {
  hat: "/images/items/star-ribbon-hat.png",
  dusk_hat: "/images/items/star-ribbon-hat.png",
  twilight_hat: "/images/items/star-ribbon-hat.png",
  frost_pin: "/images/items/silver-star-brooch.png",
  brooch: "/images/items/silver-star-brooch.png",
};

export function itemArtUrl(
  item: { id: string; imageUrl: string | null },
  apiOrigin: string,
) {
  if (Object.hasOwn(illustratedItems, item.id))
    return illustratedItems[item.id];
  return item.imageUrl ? new URL(item.imageUrl, apiOrigin).href : null;
}
