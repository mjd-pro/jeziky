import { useApp, useT } from './ctx';
import { IconBook, IconChart, IconGear, IconHome, IconSync, Logo, Wordmark } from './icons';
import { MAIN_TABS, type MainTab } from './nav';

const ICONS: Record<MainTab, typeof IconHome> = {
  home: IconHome,
  library: IconBook,
  stats: IconChart,
  sync: IconSync,
  settings: IconGear,
};

export function BottomBar({ current }: { current: MainTab }) {
  const { nav } = useApp();
  const { t } = useT();
  const label = (tab: MainTab) => (tab === 'home' ? t('today') : tab === 'sync' ? t('navSync') : t(tab));
  return (
    <nav className="bottombar glass" aria-label={t('mainNav')}>
      <div className="bottombar-in">
        <div className="bottombar-brand">
          <Logo size={34} />
          <span className="bottombar-word">
            <Wordmark height={34} />
          </span>
        </div>
        <div className="bottombar-tabs">
          {MAIN_TABS.map((tab) => {
            const Icon = ICONS[tab];
            const on = tab === current;
            return (
              <button
                key={tab}
                className={'tab' + (on ? ' on' : '')}
                aria-current={on ? 'page' : undefined}
                onClick={() => !on && nav({ name: tab })}
              >
                <span className="tab-ic">
                  <Icon />
                </span>
                <span className="tab-label">{label(tab)}</span>
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
