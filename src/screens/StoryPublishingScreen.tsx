import { useEffect, useState } from "react";

import { Tag } from "../components/Tag";
import type { CaravanApi, Listing, OutfitAnalysis, StoryDraft } from "../types/marketplace";
import type { RegistrationResult } from "./ListingRegistrationScreen";

type Props = {
  api: CaravanApi;
  registration: RegistrationResult;
  onPublished: (listing: Listing) => void;
};

export function StoryPublishingScreen({ api, registration, onPublished }: Props) {
  const { listing, outfitAssetId, sellerStory, analyzeOutfit, outfitAnalysis } = registration;
  const [analysis, setAnalysis] = useState<OutfitAnalysis | null>(outfitAnalysis);
  const [analysisLoading, setAnalysisLoading] = useState(Boolean(outfitAssetId && analyzeOutfit && !outfitAnalysis));
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [analysisReloadKey, setAnalysisReloadKey] = useState(0);
  const [includeSellerStory, setIncludeSellerStory] = useState(Boolean(sellerStory));
  const [draft, setDraft] = useState<StoryDraft | null>(null);
  const [intro, setIntro] = useState("");
  const [draftLoading, setDraftLoading] = useState(false);
  const [draftError, setDraftError] = useState<string | null>(null);
  const [publishIntro, setPublishIntro] = useState(true);
  const [publishSellerStory, setPublishSellerStory] = useState(false);
  const [publishAvatar, setPublishAvatar] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [publishError, setPublishError] = useState<string | null>(null);
  const [published, setPublished] = useState<Listing | null>(null);

  useEffect(() => {
    if (outfitAnalysis || !outfitAssetId || !analyzeOutfit) {
      setAnalysisLoading(false);
      return;
    }
    const controller = new AbortController();
    setAnalysisLoading(true);
    setAnalysisError(null);
    api.analyze(outfitAssetId, { signal: controller.signal })
      .then(setAnalysis)
      .catch((reason: unknown) => {
        if (reason instanceof DOMException && reason.name === "AbortError") return;
        setAnalysisError(messageOf(reason, "코디 특징을 분석하지 못했어요."));
      })
      .finally(() => { if (!controller.signal.aborted) setAnalysisLoading(false); });
    return () => controller.abort();
  }, [api, analyzeOutfit, outfitAnalysis, outfitAssetId, analysisReloadKey]);

  const createDraft = async () => {
    if (draftLoading) return;
    setDraftLoading(true);
    setDraftError(null);
    setDraft(null);
    try {
      const result = await api.draft(listing.id, { expectedRevision: listing.revision, includeSellerStory });
      setDraft(result);
      setIntro(result.intro);
    } catch (reason: unknown) {
      setDraftError(storyErrorMessage(reason, "소개 초안을 만들지 못했어요."));
    } finally {
      setDraftLoading(false);
    }
  };

  const publish = async () => {
    if (!draft || publishing) return;
    const trimmedIntro = intro.trim();
    if (!publishIntro) return setPublishError("소개 문구 공개에 동의해야 게시할 수 있어요.");
    if (!trimmedIntro) return setPublishError("게시할 소개 문구를 입력해 주세요.");
    if (trimmedIntro.length > 400) return setPublishError("소개 문구는 400자 이하로 입력해 주세요.");
    setPublishing(true);
    setPublishError(null);
    try {
      const result = await api.publish(listing.id, {
        draftId: draft.draftId,
        expectedRevision: listing.revision,
        intro: trimmedIntro,
        consent: { publishIntro, publishAvatar, publishSellerStory },
      });
      setPublished(result);
      onPublished(result);
    } catch (reason: unknown) {
      setPublishError(storyErrorMessage(reason, "상품을 게시하지 못했어요."));
    } finally {
      setPublishing(false);
    }
  };

  if (published) return (
    <section className="screen centered-screen"><div className="surface-card publishing-success"><div className="complete-icon">✦</div><p className="eyebrow">게시 완료</p><h1>{published.item.name}</h1><p>상인의 가방에 상품이 공개됐어요.</p><span className="active-badge">ACTIVE</span><blockquote>“{published.story?.intro}”</blockquote></div></section>
  );

  return (
    <section className="screen story-publishing-screen">
      <div className="surface-card publishing-heading"><p className="eyebrow">✦ 루미 &amp; 로아의 소개</p><h1>다음 여행자에게 전할 이야기를 만들자</h1><p>AI가 만든 초안을 확인하고, 공개할 내용을 직접 선택해 주세요.</p></div>

      {(analysisLoading || analysis || analysisError) && (
        <section className="surface-card publishing-section">
          <h2>코디 특징</h2>
          {analysisLoading && <InlineLoading text="코디의 분위기를 살펴보는 중이에요" />}
          {analysisError && <InlineError text={analysisError} onRetry={() => setAnalysisReloadKey((key) => key + 1)} />}
          {analysis && <><p>{analysis.summary}</p><div className="tag-row">{analysis.tags.map((tag) => <Tag key={tag}>{tag}</Tag>)}</div>{analysis.generationMode === "TEMPLATE" && <small className="fallback-notice">현재는 준비된 분석 결과로 보여드리고 있어요.</small>}</>}
        </section>
      )}

      <section className="surface-card publishing-section">
        <h2>소개 초안 만들기</h2>
        <label className="publishing-check"><input type="checkbox" checked={includeSellerStory} disabled={!sellerStory || draftLoading} onChange={(event) => { setIncludeSellerStory(event.target.checked); setDraft(null); setIntro(""); }} /> 입력한 사연을 소개 생성에 포함하기</label>
        <button className="merchant-bag-button" type="button" onClick={createDraft} disabled={draftLoading}>{draftLoading ? "소개를 만드는 중…" : draft ? "소개 다시 만들기" : "상인의 소개 만들기"}</button>
        {draftError && <InlineError text={draftError} onRetry={createDraft} />}
      </section>

      {draft && (
        <>
          <section className="surface-card publishing-section">
            <div className="publishing-title-row"><h2>소개 문구 확인</h2><small>{intro.length}/400</small></div>
            <textarea value={intro} maxLength={400} rows={7} onChange={(event) => setIntro(event.target.value)} />
            {draft.usedTags.length > 0 && <div className="tag-row">{draft.usedTags.map((tag) => <Tag key={tag}>{tag}</Tag>)}</div>}
            {draft.generationMode === "TEMPLATE" && <small className="fallback-notice">AI를 사용할 수 없어 템플릿 초안을 만들었어요. 자유롭게 수정할 수 있어요.</small>}
          </section>

          <section className="surface-card publishing-section consent-section">
            <h2>공개 범위 선택</h2>
            <label className="publishing-check required"><input type="checkbox" checked={publishIntro} onChange={(event) => setPublishIntro(event.target.checked)} /> 소개 문구 공개 <strong>필수</strong></label>
            <label className="publishing-check"><input type="checkbox" checked={publishSellerStory} disabled={!sellerStory} onChange={(event) => setPublishSellerStory(event.target.checked)} /> 입력한 사연 원문 공개</label>
            <label className="publishing-check"><input type="checkbox" checked={publishAvatar} disabled={!outfitAssetId} onChange={(event) => setPublishAvatar(event.target.checked)} /> 선택한 코디 이미지 공개</label>
            <p>사연과 코디 이미지는 선택한 경우에만 다른 여행자에게 공개돼요.</p>
          </section>

          {publishError && <p className="form-error" role="alert">{publishError}</p>}
          <button className="primary-button publish-button" type="button" onClick={publish} disabled={publishing || !publishIntro || !intro.trim()}>{publishing ? "상품을 게시하는 중…" : "상인의 가방에 공개하기"}</button>
        </>
      )}
    </section>
  );
}

function InlineLoading({ text }: { text: string }) { return <div className="inline-status"><span className="spinner" aria-hidden="true" /><span>{text}</span></div>; }
function InlineError({ text, onRetry }: { text: string; onRetry: () => void }) { return <div className="inline-error" role="alert"><span>{text}</span><button type="button" onClick={onRetry}>다시 시도</button></div>; }
function messageOf(reason: unknown, fallback: string) { return reason instanceof Error ? reason.message : fallback; }
function storyErrorMessage(reason: unknown, fallback: string) { const code = typeof reason === "object" && reason !== null && "code" in reason ? String(reason.code) : null; const messages: Record<string, string> = { STALE_REVISION: "상품 정보가 변경됐어요. 등록 단계부터 다시 확인해 주세요.", INVALID_STATE: "현재 상태에서는 소개를 만들거나 게시할 수 없어요.", UNAUTHENTICATED: "세션이 만료됐어요. 화면을 새로고침해 주세요." }; return (code && messages[code]) || messageOf(reason, fallback); }
