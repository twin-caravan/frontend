import { itemArtUrl } from "../utils/item-art";
import { useEffect, useState } from 'react';

import { SegmentedTabs } from '../components/SegmentedTabs';
import { Tag } from '../components/Tag';
import type { CaravanApi, Listing, TradeMode } from '../types/marketplace';
import { isAbortError, marketplaceErrorMessage } from '../utils/api-errors';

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
	const [activeTab, setActiveTab] = useState(0);

	useEffect(() => {
		const controller = new AbortController();
		setLoading(true);
		setError(null);
		api.listing(listingId, { signal: controller.signal })
			.then(setListing)
			.catch((reason: unknown) => {
				if (isAbortError(reason)) return;
				setError(marketplaceErrorMessage(reason, '상품 상세를 불러오지 못했어요.'));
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

	const imageUrl = itemArtUrl(listing.item, apiOrigin);
	const sellerAvatarUrl = listing.seller.avatarUrl
		? new URL(listing.seller.avatarUrl, apiOrigin).href
		: null;

	return (
		<section className="screen item-detail-screen">
			<SegmentedTabs
				labels={['물건 소개', '이전 주인의 코디']}
				active={activeTab}
				onChange={setActiveTab}
			/>
			<div className="detail-image">
				<span className="stage-sparkle stage-sparkle-left" aria-hidden="true">✦</span>
				<span className="stage-sparkle stage-sparkle-right" aria-hidden="true">✧</span>
				{imageUrl ? (
					<img src={imageUrl} alt={listing.item.name} />
				) : (
					<span aria-hidden="true">🎁</span>
				)}
				{activeTab === 0 && sellerAvatarUrl && (
					<button className="stage-avatar" aria-label="공개 코디 보기" type="button" onClick={() => setActiveTab(1)}>
						<img src={sellerAvatarUrl} alt="" />
					</button>
				)}
			</div>
			{activeTab === 0 ? (
				<article className="surface-card item-introduction">
					<h2>루미 &amp; 로아가 전하는 분위기</h2>
					<p>
						{listing.story?.intro ??
							'아직 이 물건에 담긴 이야기가 없어요.'}
					</p>
					{listing.story?.sellerStory && (
						<section>
							<h3>이전 주인이 남긴 사연</h3>
							<blockquote>{listing.story.sellerStory}</blockquote>
						</section>
					)}
					{listing.seller.tags.length > 0 && (
						<div className="tag-row">
							{listing.seller.tags.map((tag) => (
								<Tag key={tag}>{tag}</Tag>
							))}
						</div>
					)}
				</article>
			) : (
				<article className="surface-card previous-outfit-panel">
					{sellerAvatarUrl ? (
						<>
							<div className="previous-outfit-avatar">
								<img src={sellerAvatarUrl} alt={`${listing.seller.nickname}의 공개 코디`} />
							</div>
							<strong>{listing.seller.nickname}</strong>
							<span className="previous-outfit-label">이 물건을 남긴 여행자</span>
							<p className="previous-outfit-heading">공개 동의한 코디의 특징</p>
							{listing.seller.tags.length > 0 && (
								<div className="tag-row previous-outfit-tags">
									{listing.seller.tags.map((tag) => <Tag key={tag}>{tag}</Tag>)}
								</div>
							)}
							<p className="previous-outfit-copy">
								데모용 가상 사용자 아바타 코디입니다. 실제 연동 시 이전 주인이 공개에 동의한 코디 특징만 안내하게 표시됩니다.
							</p>
						</>
					) : (
						<div className="previous-outfit-empty" role="status">
							<span aria-hidden="true">✦</span>
							<strong>공개된 코디가 없어요</strong>
							<p>이전 주인이 공개에 동의한 정보만 보여드려요.</p>
						</div>
					)}
				</article>
			)}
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
