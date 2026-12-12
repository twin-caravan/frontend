import { useEffect, useState } from "react";

import { itemArtUrl } from "../utils/item-art";

import type {
  CaravanApi,
  Item,
  Listing,
  Trade,
  User,
} from "../types/marketplace";

type Props = {
  apiOrigin: string;
  api: CaravanApi | null;
  onAccountRefresh: (user: User) => void;
  listing: Listing;
  sentItem: Item | null;
  trade: Trade;
  onReturn: () => void;
};

export function TradeCompleteScreen({
  apiOrigin,
  api,
  onAccountRefresh,
  listing,
  sentItem,
  trade,
  onReturn,
}: Props) {
  const [refreshError, setRefreshError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!api) return;
    const controller = new AbortController();
    setRefreshError(false);
    api
      .me({ signal: controller.signal })
      .then((user) => {
        if (!controller.signal.aborted) onAccountRefresh(user);
      })
      .catch(() => {
        if (!controller.signal.aborted) setRefreshError(true);
      });
    return () => controller.abort();
  }, [api, onAccountRefresh, attempt]);

  const image = itemArtUrl(listing.item, apiOrigin);

  return (
    <section className="screen centered-screen">
      <div className="surface-card trade-complete-card">
        <div className="trade-reward" aria-hidden="true">
          <span className="trade-reward-sparkle">✦</span>
          {image ? (
            <img src={image} alt="" />
          ) : (
            <span className="complete-icon">✦</span>
          )}
          <span className="trade-reward-sparkle">✧</span>
        </div>
        <p className="eyebrow">
          {trade.mode === "PURCHASE" ? "구매 완료" : "교환 완료"}
        </p>
        <h1>새로운 이야기가 시작됐어!</h1>
        {trade.mode === "EXCHANGE" ? (
          <dl className="exchange-receipt">
            <div>
              <dt>내가 받은 물건</dt>
              <dd>
                {image && <img src={image} alt="" />}
                {listing.item.name} {trade.receivedQuantity}개
              </dd>
            </div>
            <div>
              <dt>이전 주인이 받은 물건</dt>
              {trade.sentItems.map(({ itemId, quantity }) => {
                const item = sentItem?.id === itemId ? sentItem : null;
                const art = item && itemArtUrl(item, apiOrigin);
                return (
                  <dd key={itemId}>
                    {art && <img src={art} alt="" />}
                    {item?.name ?? itemId} {quantity}개
                  </dd>
                );
              })}
            </div>
          </dl>
        ) : (
          <p>
            <strong>
              {listing.item.name} {trade.receivedQuantity}개
            </strong>
            를 받았어요.
          </p>
        )}
        <div className="completion-summary">
          {trade.mode === "PURCHASE" && (
            <span>
              {trade.paidCoins.toLocaleString("ko-KR")} 데모 재화 사용
            </span>
          )}
          <small>{new Date(trade.createdAt).toLocaleString("ko-KR")}</small>
        </div>
        {refreshError && (
          <div>
            <p role="status">
              거래는 완료됐어요. 잔액을 새로 불러오지 못했어요.
            </p>
            <button
              className="secondary-button"
              type="button"
              onClick={() => setAttempt((value) => value + 1)}
            >
              잔액 다시 불러오기
            </button>
          </div>
        )}
        <button className="primary-button" type="button" onClick={onReturn}>
          가방으로 돌아가기
        </button>
      </div>
    </section>
  );
}
