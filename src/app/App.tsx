import { useState } from "react";

import { AppHeader } from "../components/AppHeader";
import { BottomNav } from "../components/BottomNav";
import { ItemDetailScreen } from "../screens/ItemDetailScreen";
import { MerchantBagScreen } from "../screens/MerchantBagScreen";
import { MerchantHomeScreen } from "../screens/MerchantHomeScreen";
import { TradeCompleteScreen } from "../screens/TradeCompleteScreen";
import { TradeConfirmScreen } from "../screens/TradeConfirmScreen";
import type { Screen } from "../types/navigation";

export function App() {
  const [screen, setScreen] = useState<Screen>("merchant");

  const titles: Record<Screen, string> = {
    merchant: "떠돌이 상인",
    bag: "상인의 가방",
    detail: "별빛 리본 모자",
    trade: "내 취향으로 이어가기",
    complete: "거래 완료",
  };

  return (
    <div className="app-shell">
      <AppHeader title={titles[screen]} balance={1000} />
      <main className="app-content">
        {screen === "merchant" && <MerchantHomeScreen onOpenBag={() => setScreen("bag")} />}
        {screen === "bag" && <MerchantBagScreen onSelectItem={() => setScreen("detail")} />}
        {screen === "detail" && <ItemDetailScreen onTrade={() => setScreen("trade")} />}
        {screen === "trade" && <TradeConfirmScreen onComplete={() => setScreen("complete")} />}
        {screen === "complete" && <TradeCompleteScreen onReturn={() => setScreen("bag")} />}
      </main>
      <BottomNav current={screen} onNavigate={setScreen} />
    </div>
  );
}
