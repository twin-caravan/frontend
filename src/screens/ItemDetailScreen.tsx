import { useEffect, useState } from 'react';

import { SegmentedTabs } from '../components/SegmentedTabs';
import { Tag } from '../components/Tag';
import type { CaravanApi, Listing, TradeMode } from '../types/marketplace';

type ItemDetailScreenProps = {
	api: CaravanApi;
	apiOrigin: string;
	listingId: string;
	initialListing: Listing | null;
	onTrade: (mode: TradeMode) => void;
};

export function ItemDetailScreen({
	api,
	apiOrigin,
	listingId,
	initialListing,
	onTrade
}: ItemDetailScreenProps) {
	const [listing, setListing] = useState<Listing | null>(initialListing);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const [reloadKey, setReloadKey] = useState(0);

	useEffect(() => {
		const controller = new AbortController();
		setLoading(true);
		setError(null);
		api.listing(listingId, { signal: controller.signal })
			.then(setListing)
			.catch((reason: unknown) => {
				if (
					reason instanceof DOMException &&
					reason.name === 'AbortError'
				)
					return;
				setError(
					reason instanceof Error
						? reason.message
						: '상품 상세를 불러오지 못했어요.'
				);
			})
			.finally(() => {
				if (!controller.signal.aborted) setLoading(false);
			});
		return () => controller.abort();
	}, [api, listingId, reloadKey]);

	if (loading && !listing) {
		return (
			<DetailStatus
				title="상품을 불러오는 중이에요"
				description="잠시만 기다려 주세요."
				busy
			/>
		);
	}
	if (error) {
		return (
			<DetailStatus
				title="상품을 불러오지 못했어요"
				description={error}
				onRetry={() => setReloadKey((key) => key + 1)}
			/>
		);
	}
	if (!listing) {
		return (
			<DetailStatus
				title="상품을 찾을 수 없어요"
				description="판매가 종료되었거나 존재하지 않는 상품이에요."
			/>
		);
	}

	const imageUrl = listing.item.imageUrl
		? new URL(listing.item.imageUrl, apiOrigin).href
		: null;

	return (
		<section className="screen">
			<SegmentedTabs labels={['물건 소개', '이전 주인의 코디']} />
			<div className="detail-image">
				{imageUrl ? (
					<img src={imageUrl} alt={listing.item.name} />
				) : (
					<span aria-hidden="true">🎁</span>
				)}
			</div>
			<article className="surface-card">
				<h2>루미 &amp; 로아가 전하는 분위기</h2>
				<p>
					{listing.story?.intro ??
						'아직 이 물건에 담긴 이야기가 없어요.'}
				</p>
				{listing.seller.tags.length > 0 && (
					<div className="tag-row">
						{listing.seller.tags.map((tag) => (
							<Tag key={tag}>{tag}</Tag>
						))}
					</div>
				)}
			</article>
			<div className="action-row">
				<button
					className="secondary-button"
					type="button"
					onClick={() => onTrade('EXCHANGE')}
					disabled={!listing.exchangeCondition}>
					교환하기
				</button>
				<button
					className="primary-button"
					type="button"
					onClick={() => onTrade('PURCHASE')}
					disabled={listing.purchasePrice === null}>
					구매하기
				</button>
			</div>
		</section>
	);
}

function DetailStatus({
	title,
	description,
	busy = false,
	onRetry
}: {
	title: string;
	description: string;
	busy?: boolean;
	onRetry?: () => void;
}) {
	return (
		<section className="screen centered-screen">
			<div
				className="surface-card status-card"
				role={onRetry ? 'alert' : 'status'}
				aria-live="polite">
				{busy && <span className="spinner" aria-hidden="true" />}
				<h2>{title}</h2>
				<p>{description}</p>
				{onRetry && (
					<button
						className="primary-button"
						type="button"
						onClick={onRetry}>
						다시 시도
					</button>
				)}
			</div>
		</section>
	);
}
