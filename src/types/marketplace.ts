export type Item = {
  id: string;
  name: string;
  imageUrl: string | null;
  category: string;
  transferable: boolean;
};

export type Listing = {
  id: string;
  item: Item;
  status: "ACTIVE" | "SOLD" | "DRAFT" | "CANCELLED";
  revision: number;
  seller: {
    nickname: string;
    avatarUrl: string | null;
    tags: string[];
    source: string;
  };
  story: {
    intro: string;
    version: number;
    sourceType: string;
    sellerStory: string | null;
    generationMode: string;
  } | null;
  purchasePrice: number | null;
  exchangeCondition: { itemId: string; quantity: number } | null;
  createdAt: string;
  expiresAt: string | null;
};

export type CaravanApi = {
  listings: (options?: { limit?: number; cursor?: string; signal?: AbortSignal }) => Promise<{
    items: Listing[];
    nextCursor: string | null;
  }>;
  listing: (id: string, options?: { signal?: AbortSignal }) => Promise<Listing>;
  assetUrl: (path: string | null) => string | null;
};

