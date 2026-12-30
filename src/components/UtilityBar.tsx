import { ChevronDown, Moon, Sun } from 'lucide-react';
import { LANGUAGE_LIST, type LanguageCode, type Translation } from '../data/translations';

interface UtilityBarProps {
  t: Translation;
  language: LanguageCode;
  onLanguageChange: (code: LanguageCode) => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
}

export function UtilityBar({
  t,
  language,
  onLanguageChange,
  darkMode,
  onToggleDarkMode,
}: UtilityBarProps) {
  return (
    <div
      dir="ltr"
      className="flex items-center justify-between gap-gutter-sm"
      role="region"
      aria-label="Display and language preferences"
    >
      {/* Left side: Language dropdown sized to active option */}
      <div className="relative inline-grid items-center max-w-[calc(100%-52px)]">
        <label htmlFor="language-select" className="sr-only">
          {t.languageAria}
        </label>
        <span
          aria-hidden="true"
          className="col-start-1 row-start-1 inline-flex items-center min-h-[40px] invisible whitespace-nowrap border border-transparent text-label-sm font-label leading-[20px] pl-4 pr-10 py-2 pointer-events-none"
        >
          {t.nativeLabel}
        </span>
        <select
          id="language-select"
          aria-label={t.languageAria}
          value={language}
          onChange={(e) => onLanguageChange(e.target.value as LanguageCode)}
          className="col-start-1 row-start-1 w-full min-h-[40px] appearance-none rounded-pill border border-outline dark:border-dark-outline bg-surface-card dark:bg-dark-surface-card text-on-surface dark:text-dark-on-surface text-label-sm font-label leading-[20px] text-left pl-4 pr-10 py-2 focus:border-outline-focus dark:focus:border-dark-primary focus:ring-2 focus:ring-outline-focus/20 dark:focus:ring-dark-primary/25 focus:outline-none transition-colors duration-state-change cursor-pointer"
        >
          {LANGUAGE_LIST.map((lang) => (
            <option
              key={lang.code}
              value={lang.code}
              lang={lang.code}
              dir="ltr"
              className="font-label text-left bg-surface-card dark:bg-dark-surface-card text-on-surface dark:text-dark-on-surface"
            >
              {lang.nativeLabel}
            </option>
          ))}
        </select>
        <ChevronDown
          className="pointer-events-none absolute right-3.5 w-4 h-4 text-on-surface-muted dark:text-dark-on-surface-muted"
          aria-hidden="true"
        />
      </div>

      {/* Right side: Dark / Light mode icon button */}
      <button
        id="theme-toggle"
        type="button"
        aria-pressed={darkMode}
        aria-label={darkMode ? t.lightMode : t.darkMode}
        title={darkMode ? t.lightMode : t.darkMode}
        onClick={onToggleDarkMode}
        className="inline-flex items-center justify-center w-[40px] h-[40px] rounded-pill bg-surface-card dark:bg-dark-surface-card text-on-surface dark:text-dark-on-surface border border-outline dark:border-dark-outline hover:bg-primary-container dark:hover:bg-dark-primary-container hover:border-primary dark:hover:border-dark-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-outline-focus dark:focus-visible:ring-dark-primary transition-colors duration-state-change ease-state-change cursor-pointer shrink-0"
      >
        {darkMode ? (
          <Sun className="w-[18px] h-[18px] text-highlight" aria-hidden="true" />
        ) : (
          <Moon className="w-[18px] h-[18px] text-primary" aria-hidden="true" />
        )}
      </button>
    </div>
  );
}
