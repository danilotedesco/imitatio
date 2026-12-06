import { useEffect } from 'react';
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

const NAV: { to: string; label: string; icon: string; match: Route['name'][] }[] = [
  { to: '#/', label: 'Home', icon: 'home', match: ['home'] },
  { to: '#/library', label: 'My Library', icon: 'library', match: ['library', 'import', 'doc'] },
  { to: '#/practice', label: 'Practice', icon: 'practice', match: ['practice'] },
  { to: '#/progress', label: 'Progress', icon: 'progress', match: ['progress'] },
  { to: '#/settings', label: 'Settings', icon: 'settings', match: ['settings'] },
];

function useTheme() {
  const { theme, fontScale, lineHeight } = useSettings();
  useEffect(() => {
    const root = document.documentElement;
    const apply = () => {
      const dark = window.matchMedia?.('(prefers-color-scheme: dark)').matches;
      root.dataset.theme = theme === 'system' ? (dark ? 'dark' : 'light') : theme;
      const meta = document.querySelector('meta[name="theme-color"]');
      meta?.setAttribute('content', getComputedStyle(root).getPropertyValue('--bg').trim() || '#f6f5f1');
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
    case 'practice':
      screen = <Practice key={route.id ?? 'last'} id={route.id} />;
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
        {screen}
      </main>
    </div>
  );
}
