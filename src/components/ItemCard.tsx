import { itemArtUrl } from "../utils/item-art";
import type { Listing } from '../types/marketplace';

type ItemCardProps = {
	apiOrigin: string;
	listing: Listing;
	onSelect: () => void;
};

export function ItemCard({ apiOrigin, listing, onSelect }: ItemCardProps) {
	const imageUrl = itemArtUrl(listing.item, apiOrigin);

	return (
		<button className="item-card" type="button" onClick={onSelect}>
			<div className="item-placeholder">
				{imageUrl ? (
					<img src={imageUrl} alt="" />
				) : (
					<span aria-hidden="true">🎁</span>
				)}
			</div>
			<strong>{listing.item.name}</strong>
			<span>
				{listing.purchasePrice !== null
					? `${listing.purchasePrice.toLocaleString('ko-KR')} 데모 재화`
					: '교환 상품'}
			</span>
			<small>{listing.seller.nickname}의 취향</small>
		</button>
	);
}
