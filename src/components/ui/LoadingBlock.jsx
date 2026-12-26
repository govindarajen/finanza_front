import { Spinner } from 'reactstrap';
import { useTranslation } from 'react-i18next';

/** Centered spinner + "Loading..." label for pages/sections waiting on API data. */
export default function LoadingBlock({ minHeight = 160, className = '' }) {
  const { t } = useTranslation();
  return (
    <div
      className={`d-flex flex-column align-items-center justify-content-center gap-2 text-muted ${className}`}
      style={{ minHeight }}
      role="status"
      aria-live="polite"
    >
      <Spinner />
      <span className="small">{t('loading')}</span>
    </div>
  );
}
