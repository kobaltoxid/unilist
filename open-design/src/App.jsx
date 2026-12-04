import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Footer, Header, MobileNavigation } from './SiteChrome.jsx';
import Home from './Home.jsx';
import Programs from './Programs.jsx';
import University from './University.jsx';

const phoneViewport = '(max-width: 640px)';

function usePhoneViewport() {
  const [isPhone, setIsPhone] = useState(() => matchMedia(phoneViewport).matches);
  useEffect(() => {
    const media = matchMedia(phoneViewport);
    const updateViewport = (event) => setIsPhone(event.matches);
    media.addEventListener('change', updateViewport);
    return () => media.removeEventListener('change', updateViewport);
  }, []);
  return isPhone;
}

function changeView(update) {
  function commitView() {
    flushSync(update);
    window.scrollTo(0, 0);
  }

  if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    document.startViewTransition(commitView);
  } else {
    commitView();
  }
}

export default function App() {
  const [language, setLanguage] = useState('bg');
  const [route, setRoute] = useState({ page: 'home', universityId: null });
  const [programFilters, setProgramFilters] = useState();
  const [programsVisited, setProgramsVisited] = useState(false);
  const isPhone = usePhoneViewport();
  const main = useRef(null);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  function navigate(page, universityId = null, filters) {
    if (page === route.page && universityId === route.universityId && !filters) {
      window.scrollTo(0, 0);
      return;
    }
    changeView(() => {
      if (page === 'programs') {
        setProgramsVisited(true);
        if (filters) setProgramFilters(filters);
      }
      setRoute({ page, universityId });
      queueMicrotask(() => main.current?.focus({ preventScroll: true }));
    });
  }

  const openUniversity = (id) => navigate('university', id);
  const openPrograms = (filters) => navigate('programs', null, filters);
  const openHome = () => navigate('home');

  return (
    <>
      <Header
        page={route.page}
        language={language}
        navigate={navigate}
        switchLanguage={() => setLanguage((current) => (current === 'bg' ? 'en' : 'bg'))}
      />
      <main className="wrap" id="app" tabIndex={-1} ref={main}>
        <div hidden={route.page !== 'home'}>
          <Home
            language={language}
            openUniversity={openUniversity}
            openPrograms={openPrograms}
            isPhone={isPhone}
          />
        </div>
        {programsVisited && (
          <div hidden={route.page !== 'programs'}>
            <Programs
              language={language}
              openUniversity={openUniversity}
              isPhone={isPhone}
              initialFilters={programFilters}
            />
          </div>
        )}
        {route.page === 'university' && (
          <University
            key={route.universityId}
            language={language}
            universityId={route.universityId}
            openHome={openHome}
          />
        )}
      </main>
      <Footer language={language} isPhone={isPhone} />
      <MobileNavigation language={language} page={route.page} navigate={navigate} />
    </>
  );
}
