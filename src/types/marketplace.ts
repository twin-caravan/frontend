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
  status: "ACTIVE" | "SOLD" | "DRAFT" | "CANCELLED" | "EXPIRED";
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

export type Outfit = {
  assetId: string;
  imageUrl: string;
};

export type OutfitAnalysis = {
  tags: string[];
  summary: string;
  requiresReview: true;
  generationMode: "MODEL" | "TEMPLATE";
  warnings: string[];
};

export type ConnectionResponse = {
  connection: string;
  generationMode: "MODEL" | "TEMPLATE";
  warnings: string[];
};

export type User = { id: string; nickname: string; balance: number; currency: "DEMO_COIN" };
export type InventoryEntry = { item: Item; quantity: number; reservedQuantity: number };
export type TradeMode = "PURCHASE" | "EXCHANGE";
export type Trade = {
  id: string;
  listingId: string;
  mode: TradeMode;
  status: "COMPLETED";
  receivedItemId: string;
  receivedQuantity: number;
  paidCoins: number;
  sentItems: Array<{ itemId: string; quantity: number }>;
  createdAt: string;
};

export type CreateListingRequest = {
  itemId: string;
  outfitAssetId: string | null;
  sellerTags: string[];
  sellerStory: string | null;
  purchasePrice: number | null;
  exchangeCondition: { itemId: string; quantity: number } | null;
};

export type StoryDraft = {
  draftId: string;
  listingRevision: number;
  intro: string;
  usedTags: string[];
  generationMode: "MODEL" | "TEMPLATE";
  warnings: string[];
  includesSellerStory: boolean;
};

export type PublishListingRequest = {
  draftId: string;
  expectedRevision: number;
  intro: string;
  consent: {
    publishIntro: boolean;
    publishAvatar: boolean;
    publishSellerStory: boolean;
  };
};

export type CaravanApi = {
  listings: (options?: { limit?: number; cursor?: string; signal?: AbortSignal }) => Promise<{
    items: Listing[];
    nextCursor: string | null;
  }>;
  myListings: (options?: { limit?: number; cursor?: string; signal?: AbortSignal }) => Promise<{ items: Listing[]; nextCursor: string | null }>;
  trades: (options?: { limit?: number; cursor?: string; signal?: AbortSignal }) => Promise<{ items: Trade[]; nextCursor: string | null }>;
  listing: (id: string, options?: { signal?: AbortSignal }) => Promise<Listing>;
  me: (options?: { signal?: AbortSignal }) => Promise<User>;
  inventory: (options?: { signal?: AbortSignal }) => Promise<InventoryEntry[]>;
  catalog: (options?: { signal?: AbortSignal }) => Promise<Item[]>;
  outfits: (options?: { signal?: AbortSignal }) => Promise<Outfit[]>;
  analyze: (assetId: string, options?: { signal?: AbortSignal }) => Promise<OutfitAnalysis>;
  connection: (
    id: string,
    body: { buyerTags: string[]; request: string },
    options?: { signal?: AbortSignal },
  ) => Promise<ConnectionResponse>;
  trade: (body: { listingId: string; mode: TradeMode }, key: string) => Promise<Trade>;
  register: (body: CreateListingRequest) => Promise<Listing>;
  draft: (id: string, body: { expectedRevision: number; includeSellerStory: boolean }) => Promise<StoryDraft>;
  publish: (id: string, body: PublishListingRequest) => Promise<Listing>;
  withdraw: (id: string, expectedRevision: number) => Promise<Listing>;
  withdrawStory: (id: string, expectedRevision: number) => Promise<Listing>;
  assetUrl: (path: string | null) => string | null;
};

