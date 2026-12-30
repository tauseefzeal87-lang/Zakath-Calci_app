import { useEffect, useState } from 'react';
import { Download, PlusSquare, Share, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  useEffect(() => {
    if (!showIOSGuide) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowIOSGuide(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showIOSGuide]);

  if (isInstalled) {
    return null;
  }

  const buttonClassName =
    'inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-2 rounded-pill bg-surface-card dark:bg-dark-surface-card border border-outline dark:border-dark-outline text-primary dark:text-dark-primary hover:bg-primary-container dark:hover:bg-dark-primary-container text-label-sm font-label leading-none whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-outline-focus dark:focus-visible:ring-dark-primary focus-visible:ring-offset-2 focus-visible:ring-offset-surface dark:focus-visible:ring-offset-dark-surface transition-colors duration-state-change cursor-pointer';

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className={buttonClassName}
        aria-label="Install Zakath Calculator app"
      >
        <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>Install App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={buttonClassName}
          aria-label="Install Zakath Calculator on iPhone or iPad"
        >
          <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Install App</span>
        </button>

        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-gutter-md"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              className="w-full max-w-sm rounded-card bg-surface-card dark:bg-dark-surface-card border border-outline dark:border-dark-outline p-gutter-lg shadow-xl text-on-surface dark:text-dark-on-surface"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-gutter-sm">
                <h2
                  id="ios-install-title"
                  className="font-headline text-headline-md text-primary dark:text-dark-primary"
                >
                  Install on iPhone / iPad
                </h2>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close installation guide"
                  className="p-1 rounded-pill text-on-surface-muted dark:text-dark-on-surface-muted hover:bg-primary-container dark:hover:bg-dark-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-outline-focus dark:focus-visible:ring-dark-primary cursor-pointer"
                >
                  <X className="w-5 h-5" aria-hidden="true" />
                </button>
              </div>

              <ol className="mt-gutter-md flex flex-col gap-gutter-sm text-body-md text-on-surface dark:text-dark-on-surface">
                <li className="flex items-center gap-gutter-sm">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-highlight bg-primary-container dark:bg-dark-primary-container text-primary dark:text-dark-primary">
                    <Share className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <span>
                    Tap the <strong>Share</strong> button in Safari&apos;s toolbar.
                  </span>
                </li>
                <li className="flex items-center gap-gutter-sm">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-highlight bg-primary-container dark:bg-dark-primary-container text-primary dark:text-dark-primary">
                    <PlusSquare className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <span>
                    Scroll down and tap <strong>Add to Home Screen</strong>.
                  </span>
                </li>
              </ol>

              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-gutter-lg w-full min-h-[42px] rounded-pill bg-primary dark:bg-dark-primary text-on-primary dark:text-dark-on-primary hover:bg-primary-hover dark:hover:bg-dark-primary-hover font-label text-label-lg transition-colors duration-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-outline-focus dark:focus-visible:ring-dark-primary cursor-pointer"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
