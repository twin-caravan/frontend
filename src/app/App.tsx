import { useCallback, useEffect, useRef, useState } from "react";

import { AppHeader } from "../components/AppHeader";
import { ActivityHistoryScreen } from "../screens/ActivityHistoryScreen";
import { BottomNav } from "../components/BottomNav";
import { createCaravanApi } from "../caravan-api";
import { ConnectionMessageScreen } from "../screens/ConnectionMessageScreen";
import { ItemDetailScreen } from "../screens/ItemDetailScreen";
import { MerchantBagScreen } from "../screens/MerchantBagScreen";
import { MerchantHomeScreen } from "../screens/MerchantHomeScreen";
import {
  ListingRegistrationScreen,
  type RegistrationResult,
} from "../screens/ListingRegistrationScreen";
import { ListingManagementScreen } from "../screens/ListingManagementScreen";
import { StoryPublishingScreen } from "../screens/StoryPublishingScreen";
import { TradeCompleteScreen } from "../screens/TradeCompleteScreen";
import {
  TradeConfirmScreen,
  type TradeCompletion,
} from "../screens/TradeConfirmScreen";
import { WardrobeScreen } from "../screens/WardrobeScreen";
import type {
  CaravanApi,
  InventoryEntry,
  Listing,
  TradeMode,
  User,
} from "../types/marketplace";
import type { Screen } from "../types/navigation";
import { loadDraftSession, saveDraftSession } from "../utils/draft-session";
import { isAbortError, marketplaceErrorMessage } from "../utils/api-errors";

const API_ORIGIN = import.meta.env.VITE_API_ORIGIN ?? "http://127.0.0.1:8080";

const BAG_REVEAL_LIMIT = 5;

type DemoUserId = "u_buyer" | "u_seller";

export function App() {
  const [userId, setUserId] = useState<DemoUserId>("u_buyer");

  return <DemoSession key={userId} userId={userId} onUserChange={setUserId} />;
}

function DemoSession({
  userId,
  onUserChange,
}: {
  userId: DemoUserId;
  onUserChange: (userId: DemoUserId) => void;
}) {
  const [screen, setScreen] = useState<Screen>("merchant");
  const [api, setApi] = useState<CaravanApi | null>(null);
  const [sessionError, setSessionError] = useState<string | null>(null);
  const revealStorageKey = `caravan:bag-reveals:${userId}`;
  const [revealedListings, setRevealedListings] = useState<ReadonlySet<string>>(
    () => {
      try {
        const saved: unknown = JSON.parse(
          sessionStorage.getItem(revealStorageKey) ?? "[]",
        );
        return new Set(
          Array.isArray(saved)
            ? saved.filter((id) => typeof id === "string")
            : [],
        );
      } catch {
        return new Set();
      }
    },
  );

  useEffect(() => {
    try {
      sessionStorage.setItem(
        revealStorageKey,
        JSON.stringify([...revealedListings]),
      );
    } catch {
      // Keep the reveal count in memory if session storage is unavailable.
    }
  }, [revealStorageKey, revealedListings]);
  const [selectedListing, setSelectedListing] = useState<Listing | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [completedTrade, setCompletedTrade] = useState<TradeCompletion | null>(
    null,
  );
  const [tradeMode, setTradeMode] = useState<TradeMode>("PURCHASE");
  const [selectedInventoryItem, setSelectedInventoryItem] =
    useState<InventoryEntry | null>(null);
  const [publishingBack, setPublishingBack] = useState<Screen>("registration");
  const [registrationResult, setRegistrationResult] =
    useState<RegistrationResult | null>(null);
  const [selectedManagedListing, setSelectedManagedListing] =
    useState<Listing | null>(null);
  const [sessionKey, setSessionKey] = useState(0);
  const sessionRefreshInFlight = useRef(false);
  const retrySession = useCallback(() => {
    if (sessionRefreshInFlight.current) return;
    sessionRefreshInFlight.current = true;
    setSessionKey((key) => key + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    setApi(null);
    setSessionError(null);
    createCaravanApi({ origin: API_ORIGIN })
      .session(userId, { signal: controller.signal })
      .then(({ accessToken }: { accessToken: string }) => {
        if (!controller.signal.aborted) {
          sessionRefreshInFlight.current = false;
          const nextApi = createCaravanApi({
            origin: API_ORIGIN,
            token: accessToken,
            onUnauthorized: retrySession,
          });
          setApi(nextApi);
          nextApi
            .me({ signal: controller.signal })
            .then((account) => {
              if (!controller.signal.aborted) setUser(account);
            })
            .catch(() => undefined);
        }
      })
      .catch((reason: unknown) => {
        if (isAbortError(reason)) return;
        sessionRefreshInFlight.current = false;
        setSessionError(
          marketplaceErrorMessage(reason, "상인에게 연결하지 못했어요."),
        );
      });
    return () => controller.abort();
  }, [retrySession, sessionKey, userId]);
  const openDetail = (listing: Listing) => {
    setSelectedListing(listing);
    setCompletedTrade(null);
    setScreen("detail");
  };
  const finishTrade = (result: TradeCompletion) => {
    setCompletedTrade(result);
    setSelectedListing(result.listing);

    setScreen("complete");
  };
  const openTrade = (mode: TradeMode) => {
    setTradeMode(mode);
    setScreen("connection");
  };
  const goBack = () => {
    const previous: Partial<Record<Screen, Screen>> = {
      bag: "merchant",
      detail: "bag",
      connection: "detail",
      trade: "connection",
      complete: "bag",
      wardrobe: "merchant",
      registration: "wardrobe",
      "story-publishing": publishingBack,
      "activity-history": "wardrobe",
      "listing-management": "activity-history",
    };
    const target = previous[screen];
    if (target) setScreen(target);
  };

  const titles: Record<Screen, string> = {
    merchant: "떠돌이 상인",
    bag: "상인의 가방",
    detail: selectedListing?.item.name ?? "상품 상세",
    connection: "내 취향으로 이어보기",
    trade: "내 취향으로 이어가기",
    complete: "거래 완료",
    wardrobe: "내 옷장",
    registration: "물건에 취향 담기",
    "story-publishing": "소개와 공개",
    "activity-history": "거래·등록 내역",
    "listing-management": "등록 관리",
  };

  return (
    <div className="app-shell">
      <AppHeader
        title={titles[screen]}
        balance={user?.balance ?? 0}
        onBack={screen === "merchant" ? undefined : goBack}
      />
      <label className="demo-account">
        데모 계정
        <select
          value={userId}
          onChange={(event) =>
            onUserChange(
              event.target.value === "u_seller" ? "u_seller" : "u_buyer",
            )
          }
        >
          <option value="u_buyer">구매자</option>
          <option value="u_seller">판매자</option>
        </select>
      </label>
      <main className="app-content">
        {screen === "merchant" && (
          <MerchantHomeScreen onOpenBag={() => setScreen("bag")} />
        )}
        {screen === "bag" && (
          <MerchantBagScreen
            api={api}
            apiOrigin={API_ORIGIN}
            sessionError={sessionError}
            onRetrySession={retrySession}
            revealedListings={revealedListings}
            remainingReveals={Math.max(
              0,
              BAG_REVEAL_LIMIT - revealedListings.size,
            )}
            onRevealItem={(id) =>
              setRevealedListings((current) =>
                current.has(id) || current.size >= BAG_REVEAL_LIMIT
                  ? current
                  : new Set([...current, id]),
              )
            }
            onSelectItem={openDetail}
          />
        )}
        {screen === "detail" && api && selectedListing && (
          <ItemDetailScreen
            api={api}
            apiOrigin={API_ORIGIN}
            listingId={selectedListing.id}
            initialListing={selectedListing}
            onTrade={openTrade}
          />
        )}
        {screen === "connection" && api && selectedListing && (
          <ConnectionMessageScreen
            api={api}
            apiOrigin={API_ORIGIN}
            listing={selectedListing}
            onContinue={() => setScreen("trade")}
          />
        )}
        {screen === "trade" && api && selectedListing && (
          <TradeConfirmScreen
            api={api}
            apiOrigin={API_ORIGIN}
            initialMode={tradeMode}
            listing={selectedListing}
            onBack={() => setScreen("connection")}
            onComplete={finishTrade}
          />
        )}
        {screen === "complete" && completedTrade && (
          <TradeCompleteScreen
            apiOrigin={API_ORIGIN}
            api={api}
            onAccountRefresh={setUser}
            listing={completedTrade.listing}
            sentItem={completedTrade.sentItem}
            trade={completedTrade.trade}
            onReturn={() => setScreen("bag")}
          />
        )}
        {screen === "wardrobe" && (
          <WardrobeScreen
            api={api}
            apiOrigin={API_ORIGIN}
            sessionError={sessionError}
            selectedItemId={selectedInventoryItem?.item.id ?? null}
            onRetrySession={retrySession}
            onSelectItem={setSelectedInventoryItem}
            onStartRegistration={() => setScreen("registration")}
            onOpenHistory={() => setScreen("activity-history")}
          />
        )}
        {screen === "registration" && (
          <ListingRegistrationScreen
            api={api}
            apiOrigin={API_ORIGIN}
            initialItem={selectedInventoryItem}
            sessionError={sessionError}
            onRetrySession={retrySession}
            onCreated={(result) => {
              const { listing, ...metadata } = result;
              saveDraftSession(listing.id, metadata);
              setRegistrationResult(result);
              setPublishingBack("registration");
              setScreen("story-publishing");
            }}
          />
        )}
        {screen === "story-publishing" && api && registrationResult && (
          <StoryPublishingScreen
            key={registrationResult.listing.id}
            api={api}
            registration={registrationResult}
            onPublished={(listing) => {
              setRegistrationResult((current) =>
                current ? { ...current, listing } : current,
              );
            }}
          />
        )}
        {screen === "activity-history" && api && (
          <ActivityHistoryScreen
            api={api}
            apiOrigin={API_ORIGIN}
            onSelectListing={(listing) => {
              setSelectedManagedListing(listing);
              setScreen("listing-management");
            }}
            onReturnMerchant={() => setScreen("merchant")}
          />
        )}
        {screen === "listing-management" && api && selectedManagedListing && (
          <ListingManagementScreen
            api={api}
            apiOrigin={API_ORIGIN}
            initialListing={selectedManagedListing}
            onChange={setSelectedManagedListing}
            onResume={(listing) => {
              const metadata = loadDraftSession(listing.id);
              setRegistrationResult({
                listing,
                outfitAssetId: metadata?.outfitAssetId ?? null,
                sellerStory: metadata?.sellerStory ?? null,
                analyzeOutfit: metadata?.analyzeOutfit ?? false,
                outfitAnalysis: metadata?.outfitAnalysis ?? null,
              });
              setPublishingBack("listing-management");
              setScreen("story-publishing");
            }}
            onReturn={() => setScreen("activity-history")}
          />
        )}
      </main>
      <BottomNav current={screen} onNavigate={setScreen} />
    </div>
  );
}
