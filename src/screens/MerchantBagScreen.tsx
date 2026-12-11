import { useEffect, useState } from 'react';

import { ItemCard } from '../components/ItemCard';
import type { CaravanApi, Listing } from '../types/marketplace';

type MerchantBagScreenProps = {
	api: CaravanApi | null;
	apiOrigin: string;
	sessionError: string | null;
	onRetrySession: () => void;
	onSelectItem: (listing: Listing) => void;
};

export function MerchantBagScreen({
	api,
	apiOrigin,
	sessionError,
	onRetrySession,
	onSelectItem
}: MerchantBagScreenProps) {
	const [listings, setListings] = useState<Listing[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const [reloadKey, setReloadKey] = useState(0);

	useEffect(() => {
		if (!api) return;

		const controller = new AbortController();
		setLoading(true);
		setError(null);
		api.listings({ limit: 20, signal: controller.signal })
			.then(({ items }) => setListings(items))
			.catch((reason: unknown) => {
				if (
					reason instanceof DOMException &&
					reason.name === 'AbortError'
				)
					return;
				setError(
					reason instanceof Error
						? reason.message
						: '상품을 불러오지 못했어요.'
				);
			})
			.finally(() => {
				if (!controller.signal.aborted) setLoading(false);
			});

		return () => controller.abort();
	}, [api, reloadKey]);

	const retry = () => {
		if (sessionError) onRetrySession();
		else setReloadKey((key) => key + 1);
	};

	return (
		<section className="screen">
			<div className="surface-card">
				<h2>루미의 한마디</h2>
				<p>
					각기 다른 여행자의 취향을 가방에 담아왔어. 마음이 닿는
					물건을 골라봐.
				</p>
			</div>
			{!api && !sessionError && (
				<StatusCard
					title="가방을 여는 중이에요"
					description="잠시만 기다려 주세요."
					busy
				/>
			)}
			{(sessionError || error) && (
				<StatusCard
					title="가방을 열지 못했어요"
					description={
						sessionError ?? error ?? '잠시 후 다시 시도해 주세요.'
					}
					onRetry={retry}
				/>
			)}
			{api && loading && (
				<StatusCard
					title="상품을 불러오는 중이에요"
					description="상인의 가방을 살펴보고 있어요."
					busy
				/>
			)}
			{api && !loading && !error && listings.length === 0 && (
				<StatusCard
					title="가방이 비어 있어요"
					description="상인이 새 상품을 가져오면 이곳에 보여드릴게요."
				/>
			)}
			{api && !loading && !error && listings.length > 0 && (
				<div className="item-grid">
					{listings.map((listing) => (
						<ItemCard
							apiOrigin={apiOrigin}
							key={listing.id}
							listing={listing}
							onSelect={() => onSelectItem(listing)}
						/>
					))}
				</div>
			)}
		</section>
	);
}

function StatusCard({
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
	);
}
