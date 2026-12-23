import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { loginRequest, clearAuthError } from '../../redux/users/userReducer';
import { Spinner } from 'reactstrap';
import { toast, ToastContainer } from 'react-toastify';
import { useTranslation } from 'react-i18next';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faShieldHalved, faWallet, faChartPie } from '@fortawesome/free-solid-svg-icons';
import ThemeToggle from '../../components/ui/ThemeToggle';

export default function Auth() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { error } = useSelector((state) => state.account);
  const loading = useSelector((state) => state.account.loading);

  const handleLogin = (username, password) => {
    dispatch(loginRequest({ username, password, navigate }));
  };

  useEffect(() => {
    if (error) {
      if (error.includes('404')) {
        toast.error(t('auth_userNotFound'));
      } else if (error.includes('401')) {
        toast.error(t('auth_invalidCredentials'));
      }
      dispatch(clearAuthError());
    }
  }, [error, dispatch, t]);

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
            <h2 className="authBannerTitle">{t('auth_bannerTitle')}</h2>
            <p className="authBannerText">{t('authBannerText')}</p>
          </div>
          <div className="authVisualFooter">
            <span className="authPill">
              <FontAwesomeIcon icon={faWallet} className="me-2" />
              {t('landing_feature1Title')}
            </span>
            <span className="authPill">
              <FontAwesomeIcon icon={faChartPie} className="me-2" />
              {t('landing_feature3Title')}
            </span>
            <span className="authPill">
              <FontAwesomeIcon icon={faShieldHalved} className="me-2" />
              {t('settings_securityTitle')}
            </span>
          </div>
        </div>

        <div className="authFormPanel">
          <h1 className="authTitle">{t('connection')}</h1>
          <p className="authSubtitle">{t('auth_subtitle')}</p>
          <form
            className="loginForm"
            onSubmit={(e) => {
              e.preventDefault();
              const username = e.target.username.value;
              const password = e.target.password.value;
              handleLogin(username, password);
            }}
          >
            <div className="inputGroupForm">
              <label className="labelForm" htmlFor="username">{t('username')}</label>
              <input className="inputForm" type="text" id="username" name="username" autoComplete="username" required />
            </div>
            <div className="inputGroupForm">
              <label className="labelForm" htmlFor="password">{t('password')}</label>
              <input className="inputForm" type="password" id="password" name="password" autoComplete="current-password" required />
            </div>
            {loading ? (
              <div className="d-flex justify-content-center mt-2">
                <Spinner />
              </div>
            ) : (
              <button className="submitBtn" type="submit">{t('login')}</button>
            )}
            <button
              type="button"
              className="authLinkBtn"
              onClick={() => navigate('/forgot-password')}
            >
              {t('forgotPassword_link')}
            </button>
          </form>
        </div>
      </div>
      <ToastContainer />
    </div>
  );
}
