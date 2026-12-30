import { useState } from 'react';
import { Check, CheckCircle2, ChevronDown, X, XCircle } from 'lucide-react';
import type { Translation } from '../data/translations';

interface QuestionsViewProps {
  t: Translation;
}

export function QuestionsView({ t }: QuestionsViewProps) {
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  const toggleItem = (id: string) => {
    setExpandedIds((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  return (
    <div
      role="tabpanel"
      id="panel-questions"
      aria-labelledby="tab-questions"
      className="grid grid-cols-1 lg:grid-cols-[62fr_38fr] gap-gutter-md lg:gap-gutter-lg items-start"
    >
      {/* LEFT COLUMN: Expandable Accordion Cards */}
      <section aria-label="Hanafi Zakat FAQs" className="flex flex-col gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs px-0.5 sm:px-gutter-xs">
          <h2 className="font-headline text-[22px] sm:text-headline-md leading-tight text-primary dark:text-dark-primary text-balance">
            {t.faqSectionTitle}
          </h2>
          <p className="text-[14px] sm:text-[15px] leading-relaxed text-on-surface-muted dark:text-dark-on-surface-muted text-pretty">
            {t.faqSectionSubtitle}
          </p>
        </div>

        <div className="flex flex-col gap-3">
          {t.faqs.map((faq) => {
            const isExpanded = Boolean(expandedIds[faq.id]);
            const bodyId = `faq-body-${faq.id}`;
            return (
              <article
                key={faq.id}
                className="bg-surface-card dark:bg-dark-surface-card border border-outline dark:border-dark-outline rounded-accordion overflow-hidden transition-colors duration-state-change"
              >
                <h3>
                  <button
                    type="button"
                    aria-expanded={isExpanded}
                    aria-controls={bodyId}
                    onClick={() => toggleItem(faq.id)}
                    className="w-full flex items-start justify-between gap-3 sm:gap-gutter-md px-4 py-4 sm:px-5 sm:py-4 text-start hover:bg-surface-subtle dark:hover:bg-dark-surface-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-outline-focus dark:focus-visible:ring-dark-primary transition-colors duration-state-change cursor-pointer"
                  >
                    <span className="flex flex-col gap-1 min-w-0 flex-1">
                      <span className="text-[12.5px] sm:text-[13px] font-semibold tracking-wide text-primary dark:text-dark-primary leading-none">
                        {faq.category}
                      </span>
                      <span className="font-headline text-[17px] sm:text-[18px] font-bold leading-[1.35] text-on-surface dark:text-dark-on-surface text-pretty">
                        {faq.question}
                      </span>
                    </span>
                    <span className="mt-1 inline-flex items-center justify-center w-7 h-7 rounded-pill bg-primary-container/70 dark:bg-dark-primary-container/80 shrink-0">
                      <ChevronDown
                        className={`w-[18px] h-[18px] text-primary dark:text-dark-primary transition-transform duration-200 ${
                          isExpanded ? 'rotate-180' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </span>
                  </button>
                </h3>
                {isExpanded && (
                  <div
                    id={bodyId}
                    className="px-4 pb-4 pt-3 sm:px-5 sm:pb-5 sm:pt-3.5 border-t border-outline/80 dark:border-dark-outline bg-surface-subtle/40 dark:bg-dark-surface-subtle/25"
                  >
                    <p className="text-[15px] sm:text-[15.5px] leading-[1.7] text-on-surface/90 dark:text-dark-on-surface/90 text-pretty max-w-[65ch]">
                      {faq.answer}
                    </p>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </section>

      {/* RIGHT COLUMN: Sticky Quick-Reference Card ("Who Can Receive Zakat?") */}
      <aside
        className="lg:sticky lg:top-gutter-lg"
        aria-label="Zakat recipient eligibility guide"
      >
        <article className="bg-surface-card dark:bg-dark-surface-card border border-outline dark:border-dark-outline rounded-card p-4 sm:p-gutter-lg flex flex-col gap-gutter-md">
          <header className="flex flex-col gap-gutter-xs">
            <h2 className="font-headline text-[21px] sm:text-headline-md leading-tight text-primary dark:text-dark-primary text-balance">
              {t.recipientsTitle}
            </h2>
            <p className="text-[14px] leading-relaxed text-on-surface-muted dark:text-dark-on-surface-muted">
              {t.recipientsSubtitle}
            </p>
          </header>

          {/* Eligible Relatives */}
          <div className="bg-primary-container dark:bg-dark-primary-container rounded-highlight p-4 flex flex-col gap-2.5">
            <div className="flex items-center gap-2">
              <CheckCircle2
                className="w-5 h-5 text-primary dark:text-dark-primary shrink-0"
                aria-hidden="true"
              />
              <h3 className="text-[15.5px] font-semibold text-on-primary-container dark:text-dark-on-surface">
                {t.eligibleTitle}
              </h3>
            </div>
            <p className="text-[13.5px] leading-relaxed text-on-surface-muted dark:text-dark-on-surface-muted">
              {t.eligibleIntro}
            </p>
            <ul className="flex flex-col gap-2 pt-0.5">
              {t.eligibleItems.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <Check
                    className="w-4 h-4 mt-1 text-primary dark:text-dark-primary shrink-0"
                    aria-hidden="true"
                  />
                  <span className="text-[15px] leading-[1.5] text-on-surface dark:text-dark-on-surface">
                    {item}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {/* Not Eligible */}
          <div className="bg-surface-subtle dark:bg-dark-surface-subtle border border-outline dark:border-dark-outline rounded-highlight p-4 flex flex-col gap-2.5">
            <div className="flex items-center gap-2">
              <XCircle
                className="w-5 h-5 text-error dark:text-dark-error shrink-0"
                aria-hidden="true"
              />
              <h3 className="text-[15.5px] font-semibold text-on-surface dark:text-dark-on-surface">
                {t.notEligibleTitle}
              </h3>
            </div>
            <ul className="flex flex-col gap-2 pt-0.5">
              {t.notEligibleItems.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <X
                    className="w-4 h-4 mt-1 text-error dark:text-dark-error shrink-0"
                    aria-hidden="true"
                  />
                  <span className="text-[15px] leading-[1.5] text-on-surface dark:text-dark-on-surface">
                    {item}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <footer className="pt-3 border-t border-outline dark:border-dark-outline">
            <p className="text-[13.5px] leading-[1.6] text-on-surface-muted dark:text-dark-on-surface-muted text-pretty">
              {t.recipientsNote}
            </p>
          </footer>
        </article>
      </aside>
    </div>
  );
}
