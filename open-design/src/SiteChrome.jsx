import { createFormatters } from './model.js';
import { Icon } from './Shared.jsx';

const destinations = [
  { page: 'home', title: 'navUnis', icon: 'unis' },
  { page: 'programs', title: 'navPrograms', icon: 'programs' },
];

function Navigation({ label, mobile, page, navigate, t }) {
  const activePage = page === 'university' ? 'home' : page;
  return (
    <nav className={mobile ? 'tabbar' : 'top-nav'} aria-label={label}>
      {destinations.map((destination) => (
        <button
          key={destination.page}
          type="button"
          className={mobile ? 'tab' : 'nav-link'}
          aria-current={activePage === destination.page ? 'page' : undefined}
          onClick={() => navigate(destination.page)}
        >
          {mobile && <Icon name={destination.icon} />}
          <span>{t(destination.title)}</span>
        </button>
      ))}
    </nav>
  );
}

export function Header({ language, switchLanguage, page, navigate }) {
  const { t } = createFormatters(language);
  return (
    <header className="site-header">
      <div className="wrap header-inner">
        <button
          className="logo"
          type="button"
          onClick={() => navigate('home')}
          aria-label={language === 'bg' ? 'unilist.bg начало' : 'unilist.bg home'}
        >
          unilist<span>.bg</span>
        </button>
        <Navigation
          label={language === 'bg' ? 'Основна навигация' : 'Main navigation'}
          page={page}
          navigate={navigate}
          t={t}
        />
        <button
          className="lang-switch"
          id="lang-switch"
          type="button"
          aria-label={t('langSwitchName')}
          lang={language === 'bg' ? 'en' : 'bg'}
          onClick={switchLanguage}
        >
          {t('langSwitch')}
        </button>
      </div>
    </header>
  );
}

export function MobileNavigation({ language, page, navigate }) {
  return (
    <Navigation
      label={language === 'bg' ? 'Основна навигация' : 'Main navigation'}
      mobile
      page={page}
      navigate={navigate}
      t={createFormatters(language).t}
    />
  );
}

const footerPoints = [
  ['refresh', 'footerChange'],
  ['share', 'footerFree'],
  ['cal', 'footerRemind'],
];

export function Footer({ language, isPhone }) {
  const { t } = createFormatters(language);
  return (
    <footer className="site-footer">
      <div className="wrap footer-inner">
        <div className="footer-intro">
          <h2>{t('footerTitle')}</h2>
          <p>{t('footerIntro')}</p>
        </div>
        <details className="footer-more" open={!isPhone}>
          <summary>{t('footerMore')}</summary>
          <ul className="footer-points">
            {footerPoints.map(([icon, text]) => (
              <li key={text}>
                <span className="pt-icon">
                  <Icon name={icon} />
                </span>
                <div className="pt-text">
                  <span className="pt-title">{t(text + 'Title')}</span>
                  <span className="pt-body">{t(text)}</span>
                </div>
              </li>
            ))}
          </ul>
        </details>
        <div className="footer-bottom">
          <span>{t('footerBottom')}</span>
          <span>{t('footerLuck')}</span>
        </div>
      </div>
    </footer>
  );
}
