import type { Listing } from "../types/marketplace";

const labels: Record<Listing["status"], string> = {
  DRAFT: "작성 중",
  ACTIVE: "판매 중",
  SOLD: "거래 완료",
  CANCELLED: "등록 취소",
  EXPIRED: "기간 만료",
};

export function statusLabel(status: Listing["status"]) {
  return labels[status];
}
