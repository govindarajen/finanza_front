import {
    Row,
    Col,
    Button,
} from 'reactstrap';
import Footer from '../../components/Layout/Footer';
import LanguageDropDown from '../../components/ui/Navbar/LanguageDropDown';
import ThemeToggle from '../../components/ui/ThemeToggle';
import InstallAppButton from '../../components/ui/InstallAppButton';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
    faWallet, faRepeat, faChartPie, faShieldHalved,
} from '@fortawesome/free-solid-svg-icons';

export default function IndexPage() {
    const navigate = useNavigate();
    const { t } = useTranslation();

    const features = [
        { icon: faWallet, title: t('landing_feature1Title'), text: t('landing_feature1Text') },
        { icon: faRepeat, title: t('landing_feature2Title'), text: t('landing_feature2Text') },
        { icon: faChartPie, title: t('landing_feature3Title'), text: t('landing_feature3Text') },
    ];

    return (
        <div className="indexPage d-flex flex-column">
            <nav className="landing-nav">
                <a className="landing-brand" href="/" onClick={(e) => { e.preventDefault(); }}>
                    <img src="/logo.png" alt="FINANZA" />
                    <span>FINANZA</span>
                </a>
                <div className="d-flex align-items-center gap-2">
                    <InstallAppButton />
                    <ThemeToggle />
                    <LanguageDropDown />
                    <Button color="primary" onClick={() => navigate('/login')}>
                        {t('landing_loginButton')}
                    </Button>
                </div>
            </nav>

            <section className="landing-hero">
                <img className="landing-logo" src="/logo.png" alt="FINANZA" />
                <h1 className="landing-title">
                    {t('landing_title')} <span className="webName">FINANZA</span>
                </h1>
                <p className="landing-subtitle">{t('landing_subtitle')}</p>
                <div className="landing-cta">
                    <Button color="primary" size="lg" onClick={() => navigate('/login')}>
                        {t('landing_start')}
                    </Button>
                    <Button color="light" size="lg" onClick={() => document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' })}>
                        {t('landing_learnMore')}
                    </Button>
                </div>
            </section>

            <section id="features" className="featuresContainer">
                <Row className="g-4">
                    {features.map((feature) => (
                        <Col md={4} key={feature.title}>
                            <div className="featureCard p-4 text-center h-100">
                                <div className="feature-icon mb-3">
                                    <FontAwesomeIcon icon={feature.icon} />
                                </div>
                                <h3>{feature.title}</h3>
                                <p>{feature.text}</p>
                            </div>
                        </Col>
                    ))}
                </Row>
            </section>

            <section className="contactUsContainer">
                <Row className="align-items-center g-4">
                    <Col xl={6} xs={12}>
                        <div className="legalsContainer">
                            <h4>{t('landing_legalTitle')}</h4>
                            <p className="mb-0">{t('landing_legalText')}</p>
                        </div>
                    </Col>
                    <Col xl={6} xs={12} className="d-flex flex-column align-items-center align-items-xl-end">
                        <p className="d-flex align-items-center gap-2 mb-3">
                            <FontAwesomeIcon icon={faShieldHalved} />
                            {t('landing_loginPrompt')}
                        </p>
                        <Button onClick={() => navigate('/login')} color="primary" size="lg" className="contactUsBtn">
                            {t('landing_loginButton')}
                        </Button>
                    </Col>
                </Row>
            </section>

            <div className="mt-auto w-100">
                <Footer />
            </div>
        </div>
    );
}
