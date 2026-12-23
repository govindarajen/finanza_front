import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faDownload } from '@fortawesome/free-solid-svg-icons';
import { subscribeInstallPrompt, promptInstallApp, isStandaloneApp } from '../../helpers/pwa';

export default function InstallAppButton({ compact = false }) {
  const { t } = useTranslation();
  const [canInstall, setCanInstall] = useState(false);
  const [installed, setInstalled] = useState(() => isStandaloneApp());

  useEffect(() => subscribeInstallPrompt(setCanInstall), []);

  useEffect(() => {
    const media = window.matchMedia('(display-mode: standalone)');
    const onChange = () => setInstalled(isStandaloneApp());
    media.addEventListener?.('change', onChange);
    return () => media.removeEventListener?.('change', onChange);
  }, []);

  if (!canInstall || installed) return null;

  const handleInstall = async () => {
    const accepted = await promptInstallApp();
    if (accepted) setInstalled(true);
  };

  return (
    <button
      type="button"
      className={compact ? 'installAppBtn compact' : 'installAppBtn'}
      onClick={handleInstall}
      title={t('install_app')}
      aria-label={t('install_app')}
    >
      <FontAwesomeIcon icon={faDownload} />
      {!compact && <span>{t('install_app')}</span>}
    </button>
  );
}
