import { useEffect, useSyncExternalStore } from 'react';
import { useRoute, type Route } from '../router';
import { useSettings } from '../settings';
import { Icon, Logo } from './components/Icon';
import { Home } from './screens/Home';
import { Library } from './screens/Library';
import { Import } from './screens/Import';
import { DocEditor } from './screens/DocEditor';
import { Practice } from './screens/Practice';
import { Progress } from './screens/Progress';
import { SettingsScreen } from './screens/Settings';
import { Review } from './screens/Review';
import { About } from './screens/About';
import { AudioEditor } from './screens/AudioEditor';
import { AlignEditor } from './screens/AlignEditor';
import { applyUpdate, dismissUpdate, useUpdateState } from '../pwa';
import { isDatabaseBlocked, onDatabaseBlocked } from '../storage/db';

const NAV: { to: string; label: string; icon: string; match: Route['name'][] }[] = [
  { to: '#/', label: 'Home', icon: 'home', match: ['home'] },
  { to: '#/library', label: 'My Library', icon: 'library', match: ['library', 'import', 'doc', 'align', 'audio'] },
  { to: '#/practice', label: 'Practice', icon: 'practice', match: ['practice'] },
  { to: '#/review', label: 'Review', icon: 'review', match: ['review'] },
  { to: '#/progress', label: 'Progress', icon: 'progress', match: ['progress'] },
  { to: '#/settings', label: 'Settings', icon: 'settings', match: ['settings', 'about'] },
];

function useTheme() {
  const { theme, fontScale, lineHeight } = useSettings();
  useEffect(() => {
    const root = document.documentElement;
    const apply = () => {
      const dark = window.matchMedia?.('(prefers-color-scheme: dark)').matches;
      root.dataset.theme = theme === 'system' ? (dark ? 'dark' : 'light') : theme;
      const meta = document.querySelector('meta[name="theme-color"]');
      meta?.setAttribute('content', getComputedStyle(root).getPropertyValue('--bg').trim() || '#f7f6f2');
    };
    apply();
    root.style.setProperty('--font-scale', String(fontScale));
    root.style.setProperty('--line-height', String(lineHeight));
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    mq?.addEventListener('change', apply);
    return () => mq?.removeEventListener('change', apply);
  }, [theme, fontScale, lineHeight]);
}

export function App() {
  useTheme();
  const route = useRoute();

  const update = useUpdateState();
  const dbBlocked = useSyncExternalStore(onDatabaseBlocked, isDatabaseBlocked);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [route.name, route.id]);

  let screen;
  switch (route.name) {
    case 'home':
      screen = <Home />;
      break;
    case 'library':
      screen = <Library />;
      break;
    case 'import':
      screen = <Import tab={route.query.get('tab') === 'file' ? 'file' : 'paste'} />;
      break;
    case 'doc':
      screen = <DocEditor id={route.id ?? ''} />;
      break;
    case 'audio':
      screen = <AudioEditor id={route.id ?? ''} />;
      break;
    case 'align':
      screen = <AlignEditor id={route.id ?? ''} />;
      break;
    case 'practice': {
      const review = route.query.get('review') === '1';
      screen = <Practice key={`${route.id ?? 'last'}:${review}`} id={route.id} review={review} />;
      break;
    }
    case 'review':
      screen = <Review />;
      break;
    case 'about':
      screen = <About />;
      break;
    case 'progress':
      screen = <Progress />;
      break;
    case 'settings':
      screen = <SettingsScreen />;
      break;
    default:
      screen = (
        <div className="page">
          <h1>Page not found</h1>
          <a href="#/">Go home</a>
        </div>
      );
  }

  return (
    <div className="app">
      <a className="skip-link" href="#main" onClick={(e) => {
        e.preventDefault();
        // <main> is focusable only while the skip link sends focus there. With a permanent
        // tabIndex=-1, WebKit moved focus to <main> on every mouse click on a button
        // (WebKit does not focus buttons on click), which also changed where Tab continued.
        const main = document.getElementById('main');
        if (!main) return;
        main.setAttribute('tabindex', '-1');
        main.addEventListener('blur', () => main.removeAttribute('tabindex'), { once: true });
        main.focus();
      }}>
        Skip to content
      </a>
      <aside className="sidebar">
        <a className="brand" href="#/" aria-label="Imitatio home">
          <Logo />
          <span>
            <div className="brand-name">Imitatio</div>
            <div className="brand-motto">Listen · Imitate · Improve</div>
          </span>
        </a>
        <nav className="nav" aria-label="Main">
          {NAV.map((n) => (
            <a key={n.to} href={n.to} aria-current={n.match.includes(route.name) ? 'page' : undefined}>
              <Icon name={n.icon} />
              <span>{n.label}</span>
            </a>
          ))}
        </nav>
      </aside>
      <main className="main" id="main">
        {__APP_CHANNEL__ === 'preview' && (
          <div className="notice preview-banner small">
            Preview build for testing ({__APP_VERSION__}). Its data is kept apart from the public Imitatio site; export a backup of anything you want to keep.
          </div>
        )}
        {dbBlocked && (
          <div className="notice" role="alert">
            Imitatio is open in another tab or window with an older version. Close or reload that tab to finish updating your library. Your data is safe.
          </div>
        )}
        {update === 'update' && (
          <div className="notice update-banner row between" role="status">
            <span>A new version of Imitatio is ready. Reload when you are not in the middle of practice.</span>
            <span className="row">
              <button className="primary small" onClick={applyUpdate}>
                Reload
              </button>
              <button className="ghost small" onClick={dismissUpdate}>
                Later
              </button>
            </span>
          </div>
        )}
        {screen}
      </main>
    </div>
  );
}
