import { useTranslation } from 'react-i18next';
import { useApiLoadingCount } from '../../helpers/apiLoading';

/**
 * Global pending-request indicator. Shown whenever at least one API call
 * (list fetch, save, delete, ...) is in flight.
 */
export default function GlobalApiLoader() {
  const { t } = useTranslation();
  const pending = useApiLoadingCount();

  if (pending === 0) return null;

  return (
    <div className="global-api-loader" role="status" aria-live="polite" aria-label={t('loading')}>
      <div className="global-api-loader-bar" />
      <div className="global-api-loader-pill">
        <span className="spinner-border spinner-border-sm" aria-hidden="true" />
        <span>{t('loading')}</span>
      </div>
    </div>
  );
}
