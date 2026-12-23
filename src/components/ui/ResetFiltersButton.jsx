import { Button } from 'reactstrap';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faRotateLeft } from '@fortawesome/free-solid-svg-icons';
import { useTranslation } from 'react-i18next';

/** Red reset button, always placed after the last filter. */
export default function ResetFiltersButton({ onClick, showLabel = false }) {
  const { t } = useTranslation();
  return (
    <Button
      color="danger"
      size={showLabel ? undefined : 'sm'}
      onClick={onClick}
      title={t('filters_resetTitle')}
      aria-label={t('filters_resetTitle')}
      className="resetFiltersBtn flex-shrink-0"
    >
      <FontAwesomeIcon icon={faRotateLeft} className={showLabel ? 'me-1' : ''} />
      {showLabel ? t('filters_reset') : null}
    </Button>
  );
}
