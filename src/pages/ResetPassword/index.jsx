import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faShieldHalved, faWallet, faCheck } from '@fortawesome/free-solid-svg-icons';
import { Spinner } from 'reactstrap';
import { ToastContainer, toast } from 'react-toastify';

import { apiClient } from '../../helpers/apiHelper';
import ThemeToggle from '../../components/ui/ThemeToggle';

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { t } = useTranslation();

  const userId = searchParams.get('userId') || '';
  const token = searchParams.get('token') || '';
  const linkValid = !!(userId && token);

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (password.length < 8) {
      const message = t('resetPassword_minLength');
      setError(message);
      toast.error(message);
      return;
    }
    if (password !== confirm) {
      const message = t('resetPassword_mismatch');
      setError(message);
      toast.error(message);
      return;
    }
    setLoading(true);
    try {
      const response = await apiClient.post('/users/reset-password', { userId, token, newPassword: password });
      if (response.status === 200) {
        setSuccess(true);
        toast.success(t('resetPassword_success'));
      }
    } catch (err) {
      const message = err.response?.data?.error || t('resetPassword_error');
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
            <h2 className="authBannerTitle">{t('resetPassword_title')}</h2>
            <p className="authBannerText">{t('resetPassword_subtitle')}</p>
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
          {!linkValid ? (
            <>
              <h1 className="authTitle">{t('resetPassword_invalidTitle')}</h1>
              <p className="authSubtitle">{t('resetPassword_invalidLink')}</p>
              <button type="button" className="submitBtn" onClick={() => navigate('/login')}>
                {t('resetPassword_backToLogin')}
              </button>
            </>
          ) : success ? (
            <>
              <div className="d-flex align-items-center gap-2 mb-3">
                <span className="d-inline-flex align-items-center justify-content-center rounded-circle" style={{ width: 40, height: 40, background: 'rgba(132,204,22,.16)', color: '#65A30D' }}>
                  <FontAwesomeIcon icon={faCheck} />
                </span>
                <h1 className="authTitle mb-0">{t('resetPassword_successTitle')}</h1>
              </div>
              <p className="authSubtitle">{t('resetPassword_successText')}</p>
              <button type="button" className="submitBtn" onClick={() => navigate('/login')}>
                {t('resetPassword_backToLogin')}
              </button>
            </>
          ) : (
            <>
              <h1 className="authTitle">{t('resetPassword_formTitle')}</h1>
              <p className="authSubtitle">{t('resetPassword_formSubtitle')}</p>
              {error && <div className="alert mb-3 py-2 small">{error}</div>}
              <form className="loginForm" onSubmit={handleSubmit}>
                <div className="inputGroupForm">
                  <label className="labelForm" htmlFor="new-password">{t('resetPassword_newPassword')}</label>
                  <input
                    className="inputForm"
                    type="password"
                    id="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="new-password"
                    minLength={8}
                    required
                  />
                </div>
                <div className="inputGroupForm">
                  <label className="labelForm" htmlFor="confirm-password">{t('resetPassword_confirmPassword')}</label>
                  <input
                    className="inputForm"
                    type="password"
                    id="confirm-password"
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    autoComplete="new-password"
                    minLength={8}
                    required
                  />
                </div>
                {loading ? (
                  <div className="d-flex justify-content-center mt-2">
                    <Spinner />
                  </div>
                ) : (
                  <button className="submitBtn" type="submit">{t('resetPassword_submit')}</button>
                )}
              </form>
            </>
          )}
        </div>
      </div>
      <ToastContainer />
    </div>
  );
}
