// 道具箱サイドパネル。
// 全プロジェクト共有のカード一覧。ドラッグ→キャンバスに配置 / 個別削除 / 複数選択して一括削除 / 全削除 / 空カード追加
import { useEffect, useState } from 'react';
import type { Card } from '@/types';
import {
  addNoteCard,
  clearToolbox,
  removeCardFromToolbox,
  removeCardsFromToolbox,
} from '@/lib/storage';
import { CARD_DND_MIME } from '@/lib/dnd';
import { t } from '@/lib/i18n';
import { cn } from '@/lib/utils';

interface ToolboxPanelProps {
  cards: Card[];
}

export function ToolboxPanel({ cards }: ToolboxPanelProps) {
  const [selected, setSelected] = useState<Set<string>>(new Set());

  // 一覧から消えたカードは選択集合からも除く
  useEffect(() => {
    setSelected((prev) => {
      const ids = new Set(cards.map((c) => c.id));
      const next = new Set([...prev].filter((id) => ids.has(id)));
      return next.size === prev.size ? prev : next;
    });
  }, [cards]);

  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const deleteSelected = () => {
    void removeCardsFromToolbox([...selected]);
    setSelected(new Set());
  };

  const deleteAll = () => {
    if (cards.length === 0) return;
    if (window.confirm(t('toolboxClearConfirm'))) {
      void clearToolbox();
      setSelected(new Set());
    }
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="border-b border-line px-4 py-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-medium text-ink">{t('toolboxTitle')}</h2>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => void addNoteCard()}
              title={t('toolboxAddEmptyTip')}
              className="rounded-md border border-line bg-paper-raised px-2 py-1 text-xs font-medium text-ink-soft transition hover:border-accent/40 hover:text-ink"
            >
              {t('toolboxAddEmpty')}
            </button>
            <button
              type="button"
              onClick={deleteAll}
              disabled={cards.length === 0}
              title={t('toolboxClearAllTip')}
              className="rounded-md border border-line bg-paper-raised px-2 py-1 text-xs font-medium text-ink-soft transition hover:border-rel-contradict/40 hover:text-rel-contradict disabled:opacity-40"
            >
              {t('toolboxClearAll')}
            </button>
          </div>
        </div>
        <div className="mt-1 flex items-center justify-between">
          <p className="text-xs text-ink-soft">{t('toolboxItems', String(cards.length))}</p>
          {selected.size > 0 && (
            <button
              type="button"
              onClick={deleteSelected}
              className="rounded-md bg-rel-contradict/10 px-2 py-0.5 text-xs font-medium text-rel-contradict transition hover:bg-rel-contradict/20"
            >
              {t('toolboxDeleteSelected', String(selected.size))}
            </button>
          )}
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-3 py-3">
        {cards.length === 0 ? (
          <EmptyState />
        ) : (
          <ul className="flex flex-col gap-2">
            {cards.map((card) => (
              <ToolboxCard
                key={card.id}
                card={card}
                selected={selected.has(card.id)}
                onToggle={() => toggle(card.id)}
              />
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function ToolboxCard({
  card,
  selected,
  onToggle,
}: {
  card: Card;
  selected: boolean;
  onToggle: () => void;
}) {
  const handleDragStart = (event: React.DragEvent) => {
    event.dataTransfer.setData(CARD_DND_MIME, card.id);
    event.dataTransfer.effectAllowed = 'move';
  };

  return (
    <li
      draggable
      onDragStart={handleDragStart}
      style={card.color ? { borderLeftColor: card.color, borderLeftWidth: 3 } : undefined}
      className={cn(
        'group cursor-grab rounded-md border bg-paper-raised p-2.5 shadow-sm transition active:cursor-grabbing hover:shadow',
        selected ? 'border-accent ring-1 ring-accent/40' : 'border-line hover:border-accent/40',
      )}
    >
      <div className="flex items-start gap-2">
        <input
          type="checkbox"
          checked={selected}
          draggable={false}
          onClick={(e) => e.stopPropagation()}
          onChange={onToggle}
          aria-label={t('toolboxSelectCard')}
          className="mt-0.5 size-3.5 shrink-0 cursor-pointer accent-[var(--color-accent)]"
        />
        <CardFavicon card={card} />
        <div className="min-w-0 flex-1">
          <p className="line-clamp-2 text-sm font-medium leading-snug text-ink">{card.title}</p>
          <div className="mt-1 flex items-center gap-1.5 text-[11px] text-ink-soft">
            <TypeBadge type={card.type} />
            <span className="font-mono">{formatDate(card.savedAt)}</span>
          </div>
        </div>
        <button
          type="button"
          aria-label={t('toolboxRemoveCard')}
          onClick={() => void removeCardFromToolbox(card.id)}
          className="shrink-0 rounded p-1 text-ink-soft opacity-0 transition hover:bg-rel-contradict/10 hover:text-rel-contradict group-hover:opacity-100"
        >
          <TrashIcon />
        </button>
      </div>
    </li>
  );
}

function EmptyState() {
  return (
    <div className="mt-10 px-2 text-center text-sm text-ink-soft">
      <p className="font-medium text-ink">{t('toolboxEmptyTitle')}</p>
      <p className="mt-2 leading-relaxed">{t('toolboxEmptyHint')}</p>
    </div>
  );
}

function CardFavicon({ card }: { card: Card }) {
  if (!card.favicon) {
    return <div className="mt-0.5 size-4 shrink-0 rounded-sm bg-line" aria-hidden />;
  }
  return (
    <img
      src={card.favicon}
      alt=""
      className="mt-0.5 size-4 shrink-0 rounded-sm"
      onError={(e) => {
        (e.currentTarget as HTMLImageElement).style.visibility = 'hidden';
      }}
    />
  );
}

const TYPE_KEY: Record<Card['type'], string> = {
  web: 'typeWeb',
  pdf: 'typePdf',
  paper: 'typePaper',
  note: 'typeNote',
};

function TypeBadge({ type }: { type: Card['type'] }) {
  return (
    <span
      className={cn(
        'rounded-sm px-1 py-px font-medium uppercase tracking-wide',
        type === 'paper' && 'bg-rel-reference/12 text-rel-reference',
        type === 'pdf' && 'bg-accent/12 text-accent',
        type === 'web' && 'bg-ink/8 text-ink-soft',
        type === 'note' && 'bg-rel-pending/15 text-rel-pending',
      )}
    >
      {t(TYPE_KEY[type])}
    </span>
  );
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getMonth() + 1}/${d.getDate()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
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
