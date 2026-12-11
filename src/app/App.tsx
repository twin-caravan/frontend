import { useCallback, useEffect, useState } from "react";

import { AppHeader } from "../components/AppHeader";
import { BottomNav } from "../components/BottomNav";
import { createCaravanApi } from "../caravan-api.mjs";
import { ConnectionMessageScreen } from "../screens/ConnectionMessageScreen";
import { ItemDetailScreen } from "../screens/ItemDetailScreen";
import { MerchantBagScreen } from "../screens/MerchantBagScreen";
import { MerchantHomeScreen } from "../screens/MerchantHomeScreen";
import { TradeCompleteScreen } from "../screens/TradeCompleteScreen";
import { TradeConfirmScreen } from "../screens/TradeConfirmScreen";
import type { CaravanApi, Listing } from "../types/marketplace";
import type { Screen } from "../types/navigation";

const API_ORIGIN = import.meta.env.VITE_API_ORIGIN ?? "http://127.0.0.1:8080";
const makeApi = createCaravanApi as (options: { origin?: string; token?: string }) => CaravanApi & {
  session: (userId: string, options?: { signal?: AbortSignal }) => Promise<{ accessToken: string }>;
};

export function App() {
  const [screen, setScreen] = useState<Screen>("merchant");
  const [api, setApi] = useState<CaravanApi | null>(null);
  const [sessionError, setSessionError] = useState<string | null>(null);
  const [selectedListing, setSelectedListing] = useState<Listing | null>(null);
  const [sessionKey, setSessionKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setApi(null);
    setSessionError(null);
    makeApi({ origin: API_ORIGIN })
      .session("u_buyer", { signal: controller.signal })
      .then(({ accessToken }: { accessToken: string }) => {
        if (!controller.signal.aborted) {
          setApi(makeApi({ origin: API_ORIGIN, token: accessToken }));
        }
      })
      .catch((reason: unknown) => {
        if (reason instanceof DOMException && reason.name === "AbortError") return;
        setSessionError(reason instanceof Error ? reason.message : "상인에게 연결하지 못했어요.");
      });
    return () => controller.abort();
  }, [sessionKey]);

  const retrySession = useCallback(() => setSessionKey((key) => key + 1), []);
  const openDetail = (listing: Listing) => {
    setSelectedListing(listing);
    setScreen("detail");
  };
  const goBack = () => {
    const previous: Partial<Record<Screen, Screen>> = {
      bag: "merchant",
      detail: "bag",
      connection: "detail",
      trade: "connection",
      complete: "bag",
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
  };

  return (
    <div className="app-shell">
      <AppHeader title={titles[screen]} balance={1000} onBack={screen === "merchant" ? undefined : goBack} />
      <main className="app-content">
        {screen === "merchant" && <MerchantHomeScreen onOpenBag={() => setScreen("bag")} />}
        {screen === "bag" && (
          <MerchantBagScreen
            api={api}
            apiOrigin={API_ORIGIN}
            sessionError={sessionError}
            onRetrySession={retrySession}
            onSelectItem={openDetail}
          />
        )}
        {screen === "detail" && api && selectedListing && (
          <ItemDetailScreen
            api={api}
            apiOrigin={API_ORIGIN}
            listingId={selectedListing.id}
            initialListing={selectedListing}
            onTrade={() => setScreen("connection")}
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
        {screen === "trade" && <TradeConfirmScreen onComplete={() => setScreen("complete")} />}
        {screen === "complete" && <TradeCompleteScreen onReturn={() => setScreen("bag")} />}
      </main>
      <BottomNav current={screen} onNavigate={setScreen} />
    </div>
  );
}
