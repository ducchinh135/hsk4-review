import { Suspense, lazy, useEffect, useState } from 'react';
import AuthModal from './components/AuthModal.jsx';
import BottomNav from './components/BottomNav.jsx';
import Celebration from './components/Celebration.jsx';
import CompareNav from './components/CompareNav.jsx';
import GrammarNav from './components/GrammarNav.jsx';
import ListeningNav from './components/ListeningNav.jsx';
import NavBar from './components/NavBar.jsx';
import ReadingNav from './components/ReadingNav.jsx';
import Sidebar from './components/Sidebar.jsx';
import TopBar from './components/TopBar.jsx';
import { AppProvider, useApp } from './context/AppContext.jsx';
import PracticeHub from './components/PracticeHub.jsx';
import ComparePage from './pages/ComparePage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import ComparePracticePage from './pages/ComparePracticePage.jsx';
import ExamHubPage from './pages/ExamHubPage.jsx';
import ExamHistoryPage from './pages/ExamHistoryPage.jsx';
import ExamRunPage from './pages/ExamRunPage.jsx';
import Exam3HubPage from './pages/Exam3HubPage.jsx';
import Exam3RunPage from './pages/Exam3RunPage.jsx';
import GamesHubPage from './pages/GamesHubPage.jsx';
import MeteorGamePage from './pages/MeteorGamePage.jsx';
import TypeGamePage from './pages/TypeGamePage.jsx';
import GrammarPage from './pages/GrammarPage.jsx';
import GrammarPracticePage from './pages/GrammarPracticePage.jsx';
import ListeningHubPage from './pages/ListeningHubPage.jsx';
import ListeningPracticePage from './pages/ListeningPracticePage.jsx';
import ListeningTipsPage from './pages/ListeningTipsPage.jsx';
import ExercisePage from './pages/ExercisePage.jsx';
import ReadingHubPage from './pages/ReadingHubPage.jsx';
import ReadingPracticePage from './pages/ReadingPracticePage.jsx';
import ReadingTipsPage from './pages/ReadingTipsPage.jsx';
import ReviewPage from './pages/ReviewPage.jsx';
import BadgesPage from './pages/BadgesPage.jsx';
import SpeakingPage from './pages/SpeakingPage.jsx';
import SettingsPage from './pages/SettingsPage.jsx';
import TreePage from './pages/TreePage.jsx';
import MistakesPage from './pages/MistakesPage.jsx';
import WordsPage from './pages/WordsPage.jsx';
import { useHash, useRoute } from './router.jsx';
import { PAGE_TITLES, isResumable, sectionOf, showsBottomNav, showsShell } from './routes.js';
const SearchPage = lazy(() => import('./pages/SearchPage.jsx'));
const WordPage = lazy(() => import('./pages/WordPage.jsx'));
import { saveLastPage } from './dashboard.js';
import { BADGES } from './progress.js';

// The study pages are remounted (via `key`) when the lesson, filter or account data changes, so
// their lists and positions are rebuilt.
function Page({ route, viewVersion, onLogin }) {
  const hash = useHash();
  if (route.page === 'dashboard') return <DashboardPage key={viewVersion} />;
  if (route.page === 'search') return <SearchPage />;
  if (route.page === 'word') return <WordPage key={route.params.hanzi} hanzi={route.params.hanzi} />;
  if (route.page === 'tree') return <TreePage />;
  if (route.page === 'mistakes') return <MistakesPage />;
  if (route.page === 'mistakes-vocab') return <ExercisePage key={'review:' + viewVersion} type="meaning" review />;
  if (route.page === 'speaking') return <SpeakingPage />;
  if (route.page === 'badges') return <BadgesPage />;
  if (route.page === 'settings') return <SettingsPage onLogin={onLogin} />;
  if (route.page === 'exam') return <ExamHubPage key={viewVersion} />;
  if (route.page === 'exam3') return <Exam3HubPage key={viewVersion} />;
  if (route.page === 'exam3-run') return <Exam3RunPage key={'e3:' + route.params.test + ':' + viewVersion} test={route.params.test} />;
  if (route.page === 'exam-history') return <ExamHistoryPage key={viewVersion} />;
  if (route.page === 'exam-review') return <ExamRunPage key={'review:' + route.params.id} attemptId={route.params.id} />;
  if (route.page === 'exam-study' || route.page === 'exam-real') {
    return <ExamRunPage key={route.page + route.params.test + ':' + viewVersion} test={route.params.test} mode={route.page === 'exam-real' ? 'real' : 'study'} />;
  }
  if (route.page === 'games') return <GamesHubPage key={viewVersion} />;
  if (route.page === 'game-type') return <TypeGamePage key={route.params.mode + ':' + viewVersion} mode={route.params.mode} />;
  if (route.page === 'game-meteor') return <MeteorGamePage key={viewVersion} />;
  if (route.page === 'listening-tips') return <ListeningTipsPage key={route.params.part + ':' + viewVersion} part={route.params.part} />;
  if (route.page === 'listening-practice') {
    const { part, type } = route.params;
    return <ListeningPracticePage key={`${part}:${type}:${viewVersion}`} part={part} scope={type === 'mix' ? 'mix' : 'type'} type={type} />;
  }
  if (route.page === 'listening-review') return <ListeningPracticePage key={`review:${route.params.part}:${viewVersion}`} part={route.params.part} scope="review" />;
  if (route.page === 'listening-hub') return <ListeningHubPage key={route.params.part + ':' + viewVersion} part={route.params.part} />;
  if (route.page === 'reading-tips') return <ReadingTipsPage key={route.params.part + ':' + viewVersion} part={route.params.part} />;
  if (route.page === 'reading-practice') {
    const { part, type } = route.params;
    return <ReadingPracticePage key={`${part}:${type}:${viewVersion}`} part={part} scope={type === 'mix' ? 'mix' : 'type'} type={type} />;
  }
  if (route.page === 'reading-review') return <ReadingPracticePage key={`review:${route.params.part}:${viewVersion}`} part={route.params.part} scope="review" />;
  if (route.page === 'reading-hub') return <ReadingHubPage key={route.params.part + ':' + viewVersion} part={route.params.part} />;
  if (route.page === 'compare') return <ComparePage key={hash} />;
  if (route.page === 'compare-practice') return <ComparePracticePage key={'lesson:' + viewVersion} scope="lesson" />;
  if (route.page === 'compare-review') return <ComparePracticePage key={'review:' + viewVersion} scope="review" />;
  if (route.page === 'grammar') return <GrammarPage key={hash} />;
  if (route.page === 'grammar-practice') return <GrammarPracticePage key={'lesson:' + viewVersion} scope="lesson" />;
  if (route.page === 'grammar-review') return <GrammarPracticePage key={'review:' + viewVersion} scope="review" />;
  if (route.page === 'words') return <WordsPage key={viewVersion} />;
  if (route.page === 'practice') return <PracticeHub key={viewVersion} />;
  if (route.page === 'exercise') return <ExercisePage key={route.params.type + ':' + viewVersion} type={route.params.type} />;
  return <ReviewPage key={viewVersion} />;
}

function Shell() {
  const { account, speech, viewVersion, progress } = useApp();
  const route = useRoute();
  const section = sectionOf(route.page);
  const [authMode, setAuthMode] = useState(null); // null = modal closed

  useEffect(() => {
    speech.cancel();
    document.title = `${PAGE_TITLES[route.page]} · HSK4`;
    if (isResumable(route.page)) saveLastPage({ path: route.path, title: PAGE_TITLES[route.page] });
    // only when the page changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route.path]);

  if (!account.ready) return <div className="boot">Đang tải tiến độ…</div>;

  const login = () => setAuthMode('login');
  const bottom = showsBottomNav(route.page);
  const shell = showsShell(route.page);
  return (
    <div className={'app' + (bottom ? ' has-bottomnav' : '')}>
      {shell && <TopBar account={account} onLogin={login} />}
      <div className="app-body">
      {shell && <Sidebar page={route.page} />}
      <div className="app-main grid-paper">
        <div className="content">
          {['games', 'exam', 'dashboard', 'tree', 'badges', 'settings', 'mistakes', 'search', 'speaking'].includes(section) ? null : section === 'grammar' ? (
            <GrammarNav page={route.page} />
          ) : section === 'compare' ? (
            <CompareNav page={route.page} />
          ) : section === 'listening' ? (
            <ListeningNav part={route.params.part} />
          ) : section === 'reading' ? (
            <ReadingNav part={route.params.part} />
          ) : (
            <NavBar page={route.page} />
          )}
          <main>
            <Suspense fallback={null}>
              <Page route={route} viewVersion={viewVersion} onLogin={login} />
            </Suspense>
          </main>
        </div>
      </div>
      </div>
      {bottom && <BottomNav page={route.page} account={account} onLogin={login} />}

      {progress.celebration && <Celebration data={progress.celebration} badges={BADGES} onClose={progress.closeCelebration} />}
      {authMode && <AuthModal initialMode={authMode} onClose={() => setAuthMode(null)} authenticate={account.authenticate} />}
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <Shell />
    </AppProvider>
  );
}
