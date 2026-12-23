import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faShieldHalved, faWallet, faEnvelope } from '@fortawesome/free-solid-svg-icons';
import { Spinner } from 'reactstrap';
import { ToastContainer, toast } from 'react-toastify';

import { apiClient } from '../../helpers/apiHelper';
import ThemeToggle from '../../components/ui/ThemeToggle';

export default function ForgotPassword() {
  const navigate = useNavigate();
  const { t } = useTranslation();

  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [previewLink, setPreviewLink] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const value = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      const message = t('forgotPassword_invalidEmail');
      setError(message);
      toast.error(message);
      return;
    }
    setLoading(true);
    try {
      const response = await apiClient.post('/users/forgot-password', { email: value });
      setSent(true);
      setPreviewLink(response.data?.previewLink || '');
      if (response.data?.previewLink) {
        toast.info(t('forgotPassword_devLinkToast'));
      } else {
        toast.success(t('forgotPassword_success'));
      }
    } catch (err) {
      const message = err.response?.data?.error || t('forgotPassword_error');
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div id="authenticationPage" className="d-flex align-items-center justify-content-center">
      <div className="authThemeCorner">
        <ThemeToggle />
      </div>
      <div className="authShell">
        <div className="authVisual">
          <div className="authBrand">
            <img src="/logo.png" alt="FINANZA" />
            <span className="authBrandName">FINANZA</span>
          </div>
          <div>
            <h2 className="authBannerTitle">{t('forgotPassword_title')}</h2>
            <p className="authBannerText">{t('forgotPassword_subtitle')}</p>
          </div>
          <div className="authVisualFooter">
            <span className="authPill">
              <FontAwesomeIcon icon={faWallet} className="me-2" />
              {t('landing_feature1Title')}
            </span>
            <span className="authPill">
              <FontAwesomeIcon icon={faShieldHalved} className="me-2" />
              {t('settings_securityTitle')}
            </span>
          </div>
        </div>

        <div className="authFormPanel">
          {sent ? (
            <>
              <div className="d-flex align-items-center gap-2 mb-3">
                <span
                  className="d-inline-flex align-items-center justify-content-center rounded-circle"
                  style={{ width: 40, height: 40, background: 'rgba(59,130,246,.16)', color: '#3B82F6' }}
                >
                  <FontAwesomeIcon icon={faEnvelope} />
                </span>
                <h1 className="authTitle mb-0">{t('forgotPassword_sentTitle')}</h1>
              </div>
              <p className="authSubtitle">{t('forgotPassword_success')}</p>
              {previewLink && (
                <div className="alert mb-3 py-2 small">
                  <div className="fw-semibold mb-1">{t('forgotPassword_devLink')}</div>
                  <div style={{ wordBreak: 'break-all' }}>{previewLink}</div>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm mt-2"
                    onClick={() => window.location.assign(previewLink)}
                  >
                    {t('forgotPassword_openLink')}
                  </button>
                </div>
              )}
              <button type="button" className="submitBtn" onClick={() => navigate('/login')}>
                {t('forgotPassword_back')}
              </button>
            </>
          ) : (
            <>
              <h1 className="authTitle">{t('forgotPassword_formTitle')}</h1>
              <p className="authSubtitle">{t('forgotPassword_formSubtitle')}</p>
              {error && <div className="alert mb-3 py-2 small">{error}</div>}
              <form className="loginForm" onSubmit={handleSubmit}>
                <div className="inputGroupForm">
                  <label className="labelForm" htmlFor="forgot-email">{t('forgotPassword_email')}</label>
                  <input
                    className="inputForm"
                    type="email"
                    id="forgot-email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoComplete="email"
                    placeholder="nom@exemple.fr"
                    required
                  />
                </div>
                {loading ? (
                  <div className="d-flex justify-content-center mt-2">
                    <Spinner />
                  </div>
                ) : (
                  <button className="submitBtn" type="submit">{t('forgotPassword_submit')}</button>
                )}
                <button type="button" className="authLinkBtn" onClick={() => navigate('/login')}>
                  {t('forgotPassword_back')}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
      <ToastContainer />
    </div>
  );
}
