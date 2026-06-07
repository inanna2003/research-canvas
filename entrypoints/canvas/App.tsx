// キャンバスページのルート。
// 左カラム：道具箱（上）＋ ナビ（下：キャンバス / 設定）。
// 右ペイン：選択中のビュー（キャンバス本体 or 設定パネル）を表示する master-detail 構成。
import { useState } from 'react';
import { ReactFlowProvider } from '@xyflow/react';
import { useResearchData } from './useResearchData';
import { useSettings } from './useSettings';
import { ToolboxPanel } from '@/components/toolbox/ToolboxPanel';
import { CanvasView } from '@/components/canvas/CanvasView';
import { ProjectTabs } from '@/components/project/ProjectTabs';
import { SettingsPanel } from '@/components/settings/SettingsPanel';
import { t } from '@/lib/i18n';

type View = 'canvas' | 'settings';

export default function App() {
  const data = useResearchData();
  const settings = useSettings();
  const [view, setView] = useState<View>('canvas');

  if (!data) {
    return (
      <div className="flex h-full items-center justify-center text-ink-soft">
        {t('loading')}
      </div>
    );
  }

  const activeProject =
    data.projects.find((p) => p.id === data.activeProjectId) ??
    data.projects[0];

  return (
    <div className="flex h-full w-full overflow-hidden">
      {/* 左カラム：道具箱 ＋ ナビ */}
      <aside className="flex w-72 shrink-0 flex-col border-r border-line bg-paper-raised/60">
        <ToolboxPanel cards={data.toolbox} />
        <nav className="flex shrink-0 flex-col gap-0.5 border-t border-line p-2">
          <NavItem
            active={view === 'canvas'}
            onClick={() => setView('canvas')}
            icon={<BoardIcon />}
          >
            {t('navCanvas')}
          </NavItem>
          <NavItem
            active={view === 'settings'}
            onClick={() => setView('settings')}
            icon={<GearIcon />}
          >
            {t('navSettings')}
          </NavItem>
        </nav>
      </aside>

      {/* 右ペイン */}
      <main className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-3 border-b border-line bg-paper-raised/70 px-5 py-3">
          <span className="font-display text-xl font-semibold tracking-tight text-ink">
            {t('extensionName')}
          </span>
          <span className="text-ink-soft/50">/</span>
          {view === 'canvas' ? (
            <ProjectTabs
              projects={data.projects}
              activeProjectId={activeProject.id}
            />
          ) : (
            <span className="text-sm text-ink-soft">{t('settingsTitle')}</span>
          )}
        </header>

        <div className="min-h-0 flex-1">
          {view === 'canvas' ? (
            <ReactFlowProvider>
              <CanvasView
                project={activeProject}
                relationTypes={settings.relationTypes}
                selectionKey={settings.selectionKey}
              />
            </ReactFlowProvider>
          ) : (
            <div className="h-full overflow-auto">
              <SettingsPanel />
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

function NavItem({
  active,
  onClick,
  icon,
  children,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={
        'flex items-center gap-2 rounded-md px-3 py-2 text-left text-sm transition ' +
        (active
          ? 'bg-accent/10 font-medium text-ink'
          : 'text-ink-soft hover:bg-paper hover:text-ink')
      }
    >
      <span className="shrink-0">{icon}</span>
      {children}
    </button>
  );
}

function BoardIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" fill="none" aria-hidden>
      <rect x="3" y="4" width="18" height="16" rx="2" stroke="currentColor" strokeWidth="1.6" />
      <path d="M3 9h18M9 9v11" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

function GearIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" fill="none" aria-hidden>
      <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.6" />
      <path
        d="M12 2v3m0 14v3M2 12h3m14 0h3M4.9 4.9l2.1 2.1m10 10 2.1 2.1m0-14.2-2.1 2.1m-10 10-2.1 2.1"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}
