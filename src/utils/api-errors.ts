type ApiErrorLike = Error & {
  code?: string;
  status?: number;
  requestId?: string;
};

const messages: Record<string, string> = {
  UNAUTHENTICATED: "세션이 만료되어 다시 연결하고 있어요.",
  LISTING_UNAVAILABLE: "이미 거래되었거나 더 이상 이용할 수 없는 상품이에요.",
  INVALID_STATE: "현재 상태에서는 이 작업을 진행할 수 없어요.",
  STALE_REVISION:
    "다른 작업으로 정보가 변경됐어요. 최신 상태를 다시 확인해 주세요.",
  INSUFFICIENT_BALANCE: "데모 재화가 부족해요.",
  INSUFFICIENT_ITEMS: "사용 가능한 아이템 수량이 부족해요.",
  INVALID_TERMS: "가격 또는 교환 조건을 다시 확인해 주세요.",
  INVALID_ITEM_OR_ASSET: "아이템 또는 코디 정보를 다시 선택해 주세요.",
  SELF_TRADE: "내가 등록한 상품은 거래할 수 없어요.",
  IDEMPOTENCY_CONFLICT: "이전 요청과 내용이 달라 작업을 다시 시작해야 해요.",
};

export function isAbortError(reason: unknown) {
  return reason instanceof DOMException && reason.name === "AbortError";
}

export function apiErrorCode(reason: unknown) {
  return typeof reason === "object" && reason !== null && "code" in reason
    ? String(reason.code)
    : null;
}

export function marketplaceErrorMessage(reason: unknown, fallback: string) {
  const code = apiErrorCode(reason);
  if (code && messages[code]) return messages[code];
  if (reason instanceof TypeError)
    return "네트워크 연결을 확인한 뒤 다시 시도해 주세요.";
  const error = reason as ApiErrorLike;
  if (typeof error?.status === "number" && error.status >= 500)
    return "서버가 잠시 응답하지 않아요. 잠시 후 다시 시도해 주세요.";
  return reason instanceof Error &&
    reason.message &&
    !/^[A-Z_]+$/.test(reason.message)
    ? reason.message
    : fallback;
}

export function needsLatestListing(reason: unknown) {
  const code = apiErrorCode(reason);
  return (
    code === "STALE_REVISION" ||
    code === "INVALID_STATE" ||
    code === "LISTING_UNAVAILABLE"
  );
}
