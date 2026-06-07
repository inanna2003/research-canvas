// プロジェクト切替UI（設計書 §5-4）。切替・新規作成・名前変更・削除。
import type { Project } from '@/types';
import {
  createAndActivateProject,
  deleteProject,
  renameProject,
  setActiveProject,
} from '@/lib/storage';
import { t } from '@/lib/i18n';

interface ProjectTabsProps {
  projects: Project[];
  activeProjectId: string;
}

export function ProjectTabs({ projects, activeProjectId }: ProjectTabsProps) {
  const active = projects.find((p) => p.id === activeProjectId);

  const handleSwitch = (event: React.ChangeEvent<HTMLSelectElement>) => {
    void setActiveProject(event.target.value);
  };

  const handleNew = () => {
    const name = window.prompt(t('projectNamePrompt'));
    if (name && name.trim()) void createAndActivateProject(name.trim());
  };

  const handleRename = () => {
    if (!active) return;
    const name = window.prompt(t('projectNamePrompt'), active.name);
    if (name && name.trim()) void renameProject(active.id, name.trim());
  };

  const handleDelete = () => {
    if (!active || projects.length <= 1) return;
    const ok = window.confirm(t('projectDeleteConfirm', active.name));
    if (ok) void deleteProject(active.id);
  };

  return (
    <div className="flex items-center gap-1">
      <select
        value={activeProjectId}
        onChange={handleSwitch}
        className="rounded-md border border-line bg-paper-raised px-2 py-1 text-sm text-ink focus:border-accent/50 focus:outline-none"
      >
        {projects.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name}
          </option>
        ))}
      </select>

      <TabButton label={t('projectNew')} onClick={handleNew}>
        <PlusIcon />
      </TabButton>
      <TabButton label={t('projectRename')} onClick={handleRename}>
        <PencilIcon />
      </TabButton>
      <TabButton
        label={t('projectDelete')}
        onClick={handleDelete}
        disabled={projects.length <= 1}
      >
        <TrashIcon />
      </TabButton>
    </div>
  );
}

function TabButton({
  label,
  onClick,
  disabled,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className="rounded-md border border-line bg-paper-raised p-1.5 text-ink-soft transition hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
    >
      {children}
    </button>
  );
}

function PlusIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" fill="none" aria-hidden>
      <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

function PencilIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" fill="none" aria-hidden>
      <path d="M4 20h4l10-10-4-4L4 16v4Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" fill="none" aria-hidden>
      <path
        d="M4 7h16M9 7V5h6v2m-7 0v12a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1V7"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
