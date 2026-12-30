import {
  useEffect,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from 'react';
import {
  addDoc,
  collection,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  type Timestamp,
} from 'firebase/firestore';
import { CheckCircle2, Loader2, MessageSquare, Star } from 'lucide-react';
import type { LanguageCode, Translation } from '../data/translations';
import {
  db,
  getFirestoreUpgradeUrl,
  handleFirestoreError,
  isQuotaExceededError,
  OperationType,
  testConnection,
} from '../lib/firebase';

const FEEDBACK_COLLECTION = 'feedback';
const FEEDBACK_QUERY_LIMIT = 20;
// Synced verbatim with firebase-blueprint.json and firestore.rules
const FEEDBACK_NAME_MAX_LENGTH = 80;
const FEEDBACK_COMMENT_MAX_LENGTH = 1000;

interface FeedbackEntry {
  id: string;
  rating: number;
  comment: string;
  name?: string;
  language: LanguageCode;
  createdAtMs: number;
}

interface FeedbackViewProps {
  t: Translation;
  language: LanguageCode;
}

function formatFeedbackDate(ms: number, lang: string): string {
  try {
    return new Intl.DateTimeFormat(lang, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).format(new Date(ms));
  } catch {
    return new Date(ms).toLocaleDateString();
  }
}

export function FeedbackView({ t, language }: FeedbackViewProps) {
  const [rating, setRating] = useState<number>(0);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [name, setName] = useState<string>('');
  const [comment, setComment] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [submitted, setSubmitted] = useState<boolean>(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [quotaErrorUrl, setQuotaErrorUrl] = useState<string | null>(null);

  const [entries, setEntries] = useState<FeedbackEntry[]>([]);
  const [loadingList, setLoadingList] = useState<boolean>(true);
  const [listError, setListError] = useState<string | null>(null);

  // Read Firestore ONLY when the Feedback tab is opened (0 reads on Calculator/Questions tabs).
  useEffect(() => {
    let active = true;

    async function loadRecentFeedback() {
      setLoadingList(true);
      setListError(null);
      setQuotaErrorUrl(null);
      try {
        void testConnection();
        const feedbackRef = collection(db, FEEDBACK_COLLECTION);
        const recentQuery = query(
          feedbackRef,
          orderBy('createdAt', 'desc'),
          limit(FEEDBACK_QUERY_LIMIT),
        );
        const snapshot = await getDocs(recentQuery);
        if (!active) return;

        const loaded: FeedbackEntry[] = snapshot.docs.map((docSnap) => {
          const data = docSnap.data() as {
            rating?: unknown;
            comment?: unknown;
            name?: unknown;
            language?: unknown;
            createdAt?: Timestamp | null;
          };
          const createdAtMs =
            data.createdAt && typeof data.createdAt.toMillis === 'function'
              ? data.createdAt.toMillis()
              : Date.now();
          return {
            id: docSnap.id,
            rating:
              typeof data.rating === 'number'
                ? Math.min(5, Math.max(1, Math.round(data.rating)))
                : 5,
            comment: typeof data.comment === 'string' ? data.comment : '',
            name: typeof data.name === 'string' && data.name.trim() ? data.name.trim() : undefined,
            language:
              typeof data.language === 'string'
                ? (data.language as LanguageCode)
                : 'en',
            createdAtMs,
          };
        });
        setEntries(loaded);
      } catch (error) {
        if (!active) return;
        if (isQuotaExceededError(error)) {
          setListError(t.feedbackQuotaError);
          setQuotaErrorUrl(getFirestoreUpgradeUrl());
        } else {
          setListError(t.feedbackLoadError);
          try {
            handleFirestoreError(error, OperationType.LIST, FEEDBACK_COLLECTION);
          } catch {
            // Already logged structured error info; keep UI friendly.
          }
        }
      } finally {
        if (active) {
          setLoadingList(false);
        }
      }
    }

    void loadRecentFeedback();
    return () => {
      active = false;
    };
  }, [t.feedbackLoadError, t.feedbackQuotaError]);

  const activeStarDisplay = hoverRating || rating;

  const handleStarKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
      e.preventDefault();
      setRating((prev) => Math.min(5, (prev || 0) + 1));
      setSubmitted(false);
      setFormError(null);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
      e.preventDefault();
      setRating((prev) => Math.max(1, (prev || 2) - 1));
      setSubmitted(false);
      setFormError(null);
    }
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormError(null);
    setQuotaErrorUrl(null);
    setSubmitted(false);

    if (rating < 1 || rating > 5) {
      setFormError(t.feedbackRatingRequired);
      return;
    }

    const trimmedComment = comment.trim().slice(0, FEEDBACK_COMMENT_MAX_LENGTH);
    const trimmedName = name.trim().slice(0, FEEDBACK_NAME_MAX_LENGTH);

    setSubmitting(true);
    try {
      const payload: {
        rating: number;
        comment: string;
        language: LanguageCode;
        createdAt: ReturnType<typeof serverTimestamp>;
        name?: string;
      } = {
        rating: Math.round(rating),
        comment: trimmedComment,
        language,
        createdAt: serverTimestamp(),
      };
      if (trimmedName) {
        payload.name = trimmedName;
      }

      const docRef = await addDoc(collection(db, FEEDBACK_COLLECTION), payload);

      // Optimistically prepend to local list to avoid an extra Firestore re-read.
      const newEntry: FeedbackEntry = {
        id: docRef.id,
        rating: Math.round(rating),
        comment: trimmedComment,
        name: trimmedName || undefined,
        language,
        createdAtMs: Date.now(),
      };
      setEntries((prev) => [newEntry, ...prev].slice(0, FEEDBACK_QUERY_LIMIT));

      setRating(0);
      setHoverRating(0);
      setName('');
      setComment('');
      setSubmitted(true);
    } catch (error) {
      if (isQuotaExceededError(error)) {
        setFormError(t.feedbackQuotaError);
        setQuotaErrorUrl(getFirestoreUpgradeUrl());
      } else {
        setFormError(t.feedbackSubmitError);
        try {
          handleFirestoreError(error, OperationType.CREATE, FEEDBACK_COLLECTION);
        } catch {
          // Structured error info logged; keep inline error message visible.
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="tabpanel"
      id="panel-feedback"
      aria-labelledby="tab-feedback"
      className="flex flex-col gap-gutter-md lg:gap-gutter-lg w-full"
    >
      {/* Feedback Submission Card */}
        <article className="bg-surface-card dark:bg-dark-surface-card border border-outline dark:border-dark-outline rounded-card p-4 sm:p-gutter-lg flex flex-col gap-gutter-md transition-colors duration-state-change">
          <header className="flex flex-col gap-gutter-xs">
            <h2 className="font-headline text-[22px] sm:text-headline-md leading-tight text-primary dark:text-dark-primary text-balance">
              {t.feedbackTitle}
            </h2>
            <p className="text-[14px] sm:text-[15px] leading-relaxed text-on-surface-muted dark:text-dark-on-surface-muted text-pretty">
              {t.feedbackSubtitle}
            </p>
          </header>

          <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-gutter-md" noValidate>
            {/* Star Rating Picker */}
            <div className="flex flex-col gap-2">
              <label className="text-label-md text-on-surface dark:text-dark-on-surface font-medium">
                {t.feedbackRatingLabel}{' '}
                <span className="text-error dark:text-dark-error" aria-hidden="true">
                  *
                </span>
              </label>

              <div
                role="radiogroup"
                aria-label={t.feedbackRatingLabel}
                onKeyDown={handleStarKeyDown}
                onMouseLeave={() => setHoverRating(0)}
                className="flex items-center gap-1.5 sm:gap-2 flex-wrap"
              >
                {[1, 2, 3, 4, 5].map((value) => {
                  const isFilled = value <= activeStarDisplay;
                  const isSelected = value === rating;
                  return (
                    <button
                      key={value}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      aria-label={`${value} / 5`}
                      onClick={() => {
                        setRating(value);
                        setSubmitted(false);
                        setFormError(null);
                      }}
                      onMouseEnter={() => setHoverRating(value)}
                      className="p-1.5 rounded-input hover:bg-surface-subtle dark:hover:bg-dark-surface-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-outline-focus dark:focus-visible:ring-dark-primary transition-colors duration-state-change cursor-pointer"
                    >
                      <Star
                        className={`w-8 h-8 sm:w-9 sm:h-9 transition-transform duration-150 ${
                          isFilled
                            ? 'fill-[#FFC53D] text-[#D99B00] dark:fill-[#FFC53D] dark:text-[#FFC53D] scale-105'
                            : 'text-outline-input dark:text-dark-outline-input'
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  );
                })}
                {rating > 0 && (
                  <span className="ms-2 text-body-sm font-medium text-primary dark:text-dark-primary">
                    {rating} / 5
                  </span>
                )}
              </div>
            </div>

            {/* Optional Display Name */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="feedback-name"
                  className="text-label-md text-on-surface dark:text-dark-on-surface font-medium"
                >
                  {t.feedbackNameLabel}
                </label>
                <span className="text-[12px] text-on-surface-muted dark:text-dark-on-surface-muted tabular-nums">
                  {name.length} / {FEEDBACK_NAME_MAX_LENGTH}
                </span>
              </div>
              <input
                id="feedback-name"
                type="text"
                maxLength={FEEDBACK_NAME_MAX_LENGTH}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setSubmitted(false);
                }}
                placeholder={t.feedbackNamePlaceholder}
                className="w-full min-h-[44px] px-3.5 py-2.5 bg-surface-card dark:bg-dark-surface-card border border-outline-input dark:border-dark-outline-input rounded-input text-body-md text-on-surface dark:text-dark-on-surface placeholder:text-on-surface-muted/65 dark:placeholder:text-dark-on-surface-muted/65 focus:outline-none focus:ring-2 focus:ring-outline-focus dark:focus:ring-dark-primary focus:border-primary dark:focus:border-dark-primary transition-colors duration-state-change"
              />
            </div>

            {/* Comment Textarea */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="feedback-comment"
                  className="text-label-md text-on-surface dark:text-dark-on-surface font-medium"
                >
                  {t.feedbackCommentLabel}
                </label>
                <span className="text-[12px] text-on-surface-muted dark:text-dark-on-surface-muted tabular-nums">
                  {comment.length} / {FEEDBACK_COMMENT_MAX_LENGTH}
                </span>
              </div>
              <textarea
                id="feedback-comment"
                rows={4}
                maxLength={FEEDBACK_COMMENT_MAX_LENGTH}
                value={comment}
                onChange={(e) => {
                  setComment(e.target.value);
                  setSubmitted(false);
                }}
                placeholder={t.feedbackCommentPlaceholder}
                className="w-full px-3.5 py-2.5 bg-surface-card dark:bg-dark-surface-card border border-outline-input dark:border-dark-outline-input rounded-input text-body-md leading-relaxed text-on-surface dark:text-dark-on-surface placeholder:text-on-surface-muted/65 dark:placeholder:text-dark-on-surface-muted/65 focus:outline-none focus:ring-2 focus:ring-outline-focus dark:focus:ring-dark-primary focus:border-primary dark:focus:border-dark-primary transition-colors duration-state-change resize-y min-h-[108px]"
              />
            </div>

            {/* Error or Success Banner */}
            {formError && (
              <div
                role="alert"
                className="rounded-highlight border border-error/40 dark:border-dark-error/40 bg-error/5 dark:bg-dark-error/10 px-3.5 py-2.5 text-body-sm text-error dark:text-dark-error flex flex-col gap-1"
              >
                <span>{formError}</span>
                {quotaErrorUrl && (
                  <a
                    href={quotaErrorUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline font-medium hover:opacity-80"
                  >
                    Manage Firestore quota
                  </a>
                )}
              </div>
            )}

            {submitted && (
              <div
                role="status"
                className="rounded-highlight border border-primary/25 dark:border-dark-primary/30 bg-primary-container dark:bg-dark-primary-container px-3.5 py-2.5 text-body-sm text-on-primary-container dark:text-dark-on-surface flex items-center gap-2"
              >
                <CheckCircle2
                  className="w-4 h-4 text-primary dark:text-dark-primary shrink-0"
                  aria-hidden="true"
                />
                <span>{t.feedbackSuccess}</span>
              </div>
            )}

            {/* Submit Button */}
            <div className="flex items-center justify-end">
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-gutter-lg rounded-pill bg-primary dark:bg-dark-primary text-on-primary dark:text-dark-on-primary font-label text-label-md hover:bg-primary-hover dark:hover:bg-dark-primary-hover disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-outline-focus dark:focus-visible:ring-dark-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface-card dark:focus-visible:ring-offset-dark-surface-card transition-colors duration-state-change cursor-pointer"
              >
                {submitting && (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                )}
                <span>{submitting ? t.feedbackSubmitting : t.feedbackSubmit}</span>
              </button>
            </div>
          </form>
        </article>

        {/* Recent Feedback List */}
        <section
          aria-label={t.feedbackRecentTitle}
          className="flex flex-col gap-3"
        >
          <h3 className="font-headline text-[19px] sm:text-[20px] font-bold text-primary dark:text-dark-primary px-0.5 sm:px-gutter-xs">
            {t.feedbackRecentTitle}
          </h3>

          {loadingList ? (
            <div className="bg-surface-card dark:bg-dark-surface-card border border-outline dark:border-dark-outline rounded-card p-6 flex items-center justify-center gap-2 text-body-sm text-on-surface-muted dark:text-dark-on-surface-muted">
              <Loader2 className="w-4 h-4 animate-spin text-primary dark:text-dark-primary" aria-hidden="true" />
              <span>{t.feedbackLoading}</span>
            </div>
          ) : listError ? (
            <div
              role="alert"
              className="bg-surface-card dark:bg-dark-surface-card border border-error/40 dark:border-dark-error/40 rounded-card p-4 text-body-sm text-error dark:text-dark-error flex flex-col gap-1"
            >
              <span>{listError}</span>
              {quotaErrorUrl && (
                <a
                  href={quotaErrorUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline font-medium hover:opacity-80"
                >
                  Manage Firestore quota
                </a>
              )}
            </div>
          ) : entries.length === 0 ? (
            <div className="bg-surface-card dark:bg-dark-surface-card border border-outline dark:border-dark-outline rounded-card p-6 flex flex-col items-center justify-center gap-2 text-center">
              <MessageSquare
                className="w-6 h-6 text-on-surface-muted/60 dark:text-dark-on-surface-muted/60"
                aria-hidden="true"
              />
              <p className="text-body-sm text-on-surface-muted dark:text-dark-on-surface-muted">
                {t.feedbackEmpty}
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {entries.map((entry) => (
                <article
                  key={entry.id}
                  className="bg-surface-card dark:bg-dark-surface-card border border-outline dark:border-dark-outline rounded-accordion p-4 sm:p-5 flex flex-col gap-2.5 transition-colors duration-state-change"
                >
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2">
                      <div
                        className="flex items-center gap-0.5"
                        aria-label={`${entry.rating} / 5`}
                      >
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            className={`w-4 h-4 ${
                              star <= entry.rating
                                ? 'fill-[#FFC53D] text-[#D99B00] dark:fill-[#FFC53D] dark:text-[#FFC53D]'
                                : 'text-outline-input/60 dark:text-dark-outline-input/60'
                            }`}
                            aria-hidden="true"
                          />
                        ))}
                      </div>
                      <span className="text-[14px] font-semibold text-on-surface dark:text-dark-on-surface">
                        {entry.name ?? t.feedbackAnonymous}
                      </span>
                    </div>
                    <time
                      dateTime={new Date(entry.createdAtMs).toISOString()}
                      className="text-[12.5px] text-on-surface-muted dark:text-dark-on-surface-muted tabular-nums"
                    >
                      {formatFeedbackDate(entry.createdAtMs, language)}
                    </time>
                  </div>
                  {entry.comment && (
                    <p className="text-[15px] leading-[1.6] text-on-surface/90 dark:text-dark-on-surface/90 whitespace-pre-wrap break-words">
                      {entry.comment}
                    </p>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
    </div>
  );
}
