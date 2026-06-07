// キャンバス上の配置済みカード（設計書 §5-3 CardNode）。
// 幅は固定・高さは内容に応じて auto。メモはインライン編集できる。
//
// 接続UI：縁への近接でスライムハンドル（接続開始）を出す。ハンドルは常時マウントし、
// 押下中・接続中は再計算せず保持する（押下と同時に消えると接続が壊れるため）。
// 中央の本体を掴めばカード移動、縁から引けば接続、と操作を分ける。
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Handle,
  Position,
  useReactFlow,
  type Node,
  type NodeProps,
} from '@xyflow/react';
import type { Card, Placement } from '@/types';
import {
  copyPlacementToToolbox,
  removePlacement,
  updateCard,
  updateCardMemo,
} from '@/lib/storage';
import { openPdf } from '@/lib/pdf';
import { debounce } from '@/lib/debounce';
import { nearestBorderPoint, type Point } from './edgeUtils';
import { SlimeHandle } from './SlimeHandle';
import { useConnectionState } from './connectionContext';
import { cn } from '@/lib/utils';
import { t } from '@/lib/i18n';

export interface CardNodeData extends Record<string, unknown> {
  placement: Placement;
  projectId: string;
}

export type CardNodeType = Node<CardNodeData, 'card'>;

// 縁とみなすスクリーン距離（px）。ズームに依らず一定の操作感にする。少し広めにして掴みやすく。
const EDGE_THRESHOLD = 28;
const OFFSCREEN: Point = { x: -9999, y: -9999 };

export function CardNode({ data, dragging, selected }: NodeProps<CardNodeType>) {
  const { card } = data.placement;
  const { isConnecting } = useConnectionState();
  const { getZoom } = useReactFlow();

  const wrapperRef = useRef<HTMLDivElement>(null);
  const [slime, setSlime] = useState<Point | null>(null);
  const [memo, setMemo] = useState(card.memo ?? '');

  // 接続の開始/終了の切り替わりで玉を消す。これが無いと、接続後にカーソルが別カードへ
  // 移ったまま元カードの玉が残留する（再計算が走らないため）。
  useEffect(() => {
    setSlime(null);
  }, [isConnecting]);

  // カード編集（タイトル・URL・色）
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(card.title);
  const [url, setUrl] = useState(card.url);
  useEffect(() => {
    if (!editing) {
      setTitle(card.title);
      setUrl(card.url);
    }
  }, [card.title, card.url, editing]);
  const persistCard = useMemo(
    () => debounce((patch: Partial<Card>) => void updateCard(card.id, patch), 400),
    [card.id],
  );

  // メモ保存は 500ms の debounce を挟む（頻繁な書き込みを防ぐ）
  const persistMemo = useMemo(
    () => debounce((value: string) => void updateCardMemo(card.id, value), 500),
    [card.id],
  );

  const handleMemoChange = (event: React.ChangeEvent<HTMLTextAreaElement>) => {
    const value = event.target.value;
    setMemo(value);
    persistMemo(value);
  };

  // カーソルと縁の距離を測り、近ければ最近傍の縁点に円形ハンドルを出す。
  // ・押下中（ノードドラッグ中）／接続中は再計算しない＝ハンドルを保持する
  // ・座標はズーム補正してローカル系に統一し、距離判定はスクリーンpxで一定にする
  const handleMouseMove = (event: React.MouseEvent) => {
    if (isConnecting || event.buttons !== 0) return;
    const rect = wrapperRef.current?.getBoundingClientRect();
    if (!rect) return;
    const zoom = getZoom() || 1;
    const w = rect.width / zoom;
    const h = rect.height / zoom;
    const px = (event.clientX - rect.left) / zoom;
    const py = (event.clientY - rect.top) / zoom;
    const point = nearestBorderPoint(px, py, w, h);
    const distScreen = Math.hypot(px - point.x, py - point.y) * zoom;
    const near = distScreen <= EDGE_THRESHOLD;

    setSlime((prev) => {
      if (!near) return prev === null ? prev : null;
      if (prev && Math.abs(prev.x - point.x) < 0.5 && Math.abs(prev.y - point.y) < 0.5) {
        return prev;
      }
      return point;
    });
  };

  const handleMouseLeave = () => {
    if (!isConnecting) setSlime(null);
  };

  const grabbable = slime !== null && !isConnecting;
  const slimeVisible = slime !== null;
  const slimePos = slime ?? OFFSCREEN;

  const isPdfLike = card.type === 'pdf' || card.type === 'paper';

  return (
    <div
      ref={wrapperRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={cn(
        'relative w-72 overflow-visible rounded-lg border bg-paper-raised transition-shadow',
        dragging ? 'shadow-2xl' : 'shadow-md',
        selected
          ? 'border-accent ring-2 ring-accent/40'
          : 'border-line',
      )}
    >
      {/* 接続中だけ有効になる全面ターゲットハンドル。カードのどこでドロップしても接続先になる。 */}
      <Handle
        id="target"
        type="target"
        position={Position.Top}
        isConnectableStart={false}
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          transform: 'none',
          borderRadius: 8,
          border: 'none',
          background: 'transparent',
          pointerEvents: isConnecting ? 'all' : 'none',
          zIndex: isConnecting ? 15 : -1,
        }}
      />

      {/* 接続開始ハンドルは常時マウント（押下中に消えないように） */}
      <SlimeHandle
        x={slimePos.x}
        y={slimePos.y}
        visible={slimeVisible}
        grabbable={grabbable}
      />

      {/* カード色のアクセント（設定時のみ） */}
      {card.color && (
        <div
          className="h-1.5 w-full rounded-t-lg"
          style={{ background: card.color }}
          aria-hidden
        />
      )}

      {/* ヘッダー：favicon・タイトル・操作ボタン群 */}
      <div className="flex items-start gap-2 border-b border-line px-3 py-2">
        {card.type !== 'note' && <Favicon src={card.favicon} />}
        {card.url ? (
          <a
            href={card.url}
            target="_blank"
            rel="noreferrer"
            draggable={false}
            className="nodrag line-clamp-2 min-w-0 flex-1 text-sm font-medium leading-snug text-ink hover:text-accent hover:underline"
            title={card.url}
          >
            {card.title}
          </a>
        ) : (
          <span className="line-clamp-2 min-w-0 flex-1 text-sm font-medium leading-snug text-ink">
            {card.title}
          </span>
        )}
        <div className="flex shrink-0 items-center gap-0.5">
          {isPdfLike && (
            <IconButton
              label={t('cardOpenPdf')}
              onClick={() => void openPdf(card)}
              className="hover:bg-accent/10 hover:text-accent"
            >
              <PdfIcon />
            </IconButton>
          )}
          <IconButton
            label={t('cardEdit')}
            onClick={() => setEditing((v) => !v)}
            className={editing ? 'bg-accent/10 text-accent' : 'hover:bg-ink/10'}
          >
            <PencilIcon />
          </IconButton>
          <IconButton
            label={t('cardCopyToToolbox')}
            onClick={() => void copyPlacementToToolbox(data.projectId, card.id)}
            className="hover:bg-ink/10"
          >
            <CopyIcon />
          </IconButton>
          <IconButton
            label={t('cardRemoveFromCanvas')}
            onClick={() => void removePlacement(data.projectId, card.id)}
            className="hover:bg-rel-contradict/10 hover:text-rel-contradict"
          >
            <CloseIcon />
          </IconButton>
        </div>
      </div>

      <div className="flex flex-col gap-2 px-3 py-2.5">
        {editing && (
          <div className="nodrag flex flex-col gap-2 rounded-md border border-line bg-paper/60 p-2">
            <label className="flex flex-col gap-1 text-[11px] text-ink-soft">
              {t('cardFieldTitle')}
              <input
                type="text"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  persistCard({ title: e.target.value });
                }}
                className="rounded border border-line bg-paper-raised px-2 py-1 text-sm text-ink focus:border-accent/50 focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1 text-[11px] text-ink-soft">
              {t('cardFieldUrl')}
              <input
                type="url"
                value={url}
                placeholder="https://…"
                onChange={(e) => {
                  setUrl(e.target.value);
                  persistCard({ url: e.target.value });
                }}
                className="rounded border border-line bg-paper-raised px-2 py-1 text-sm text-ink focus:border-accent/50 focus:outline-none"
              />
            </label>
            <div className="flex items-center gap-2 text-[11px] text-ink-soft">
              {t('cardFieldColor')}
              <input
                type="color"
                value={card.color ?? '#8a5a2b'}
                onChange={(e) => void updateCard(card.id, { color: e.target.value })}
                className="size-7 cursor-pointer rounded border border-line bg-transparent"
                aria-label={t('cardColorAria')}
              />
              {card.color && (
                <button
                  type="button"
                  onClick={() => void updateCard(card.id, { color: undefined })}
                  className="rounded px-1.5 py-0.5 text-ink-soft hover:text-ink"
                >
                  {t('cardClearColor')}
                </button>
              )}
            </div>
          </div>
        )}

        {card.type === 'paper' && <PaperMeta card={card} />}

        {card.ogImage && (
          <img
            src={card.ogImage}
            alt=""
            className="h-28 w-full rounded-md object-cover"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).style.display = 'none';
            }}
          />
        )}

        {card.selectedText && (
          <blockquote className="border-l-2 border-accent/50 pl-2 text-[13px] leading-relaxed text-ink">
            {card.selectedText}
          </blockquote>
        )}

        {(card.abstract || card.ogDescription) && (
          <p className="line-clamp-3 text-xs leading-relaxed text-ink-soft">
            {card.abstract ?? card.ogDescription}
          </p>
        )}

        <textarea
          value={memo}
          onChange={handleMemoChange}
          placeholder={t('cardMemoPlaceholder')}
          rows={2}
          className={cn(
            'nodrag w-full resize-none rounded-md border border-line bg-paper/60 px-2 py-1.5',
            'text-xs leading-relaxed text-ink placeholder:text-ink-soft/60',
            'focus:border-accent/50 focus:outline-none',
          )}
        />

        <time className="font-mono text-[10px] text-ink-soft">
          {formatDate(card.savedAt)}
        </time>
      </div>
    </div>
  );
}

// 論文カードのメタ情報（著者・誌名・年・被引用数）
function PaperMeta({ card }: { card: Placement['card'] }) {
  const authorLine = card.authors?.length
    ? card.authors.slice(0, 3).join(', ') + (card.authors.length > 3 ? ' et al.' : '')
    : undefined;
  return (
    <div className="rounded-md bg-rel-reference/8 px-2 py-1.5 text-[11px] leading-relaxed text-ink-soft">
      {authorLine && <div className="text-ink">{authorLine}</div>}
      <div className="flex flex-wrap gap-x-2 font-mono">
        {card.journal && <span>{card.journal}</span>}
        {card.year && <span>{card.year}</span>}
        {typeof card.citationCount === 'number' && (
          <span>{t('paperCitations', String(card.citationCount))}</span>
        )}
      </div>
    </div>
  );
}

function IconButton({
  label,
  onClick,
  className,
  children,
}: {
  label: string;
  onClick: () => void;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={cn('nodrag rounded p-0.5 text-ink-soft transition', className)}
    >
      {children}
    </button>
  );
}

function Favicon({ src }: { src?: string }) {
  if (!src) {
    return <div className="mt-0.5 size-4 shrink-0 rounded-sm bg-line" aria-hidden />;
  }
  return (
    <img
      src={src}
      alt=""
      className="mt-0.5 size-4 shrink-0 rounded-sm"
      onError={(e) => {
        (e.currentTarget as HTMLImageElement).style.visibility = 'hidden';
      }}
    />
  );
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function CloseIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" fill="none" aria-hidden>
      <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

function CopyIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" fill="none" aria-hidden>
      <rect x="8" y="8" width="11" height="11" rx="2" stroke="currentColor" strokeWidth="1.6" />
      <path d="M5 15V6a1 1 0 0 1 1-1h9" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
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

function PdfIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" fill="none" aria-hidden>
      <path d="M7 3h7l5 5v13a0 0 0 0 1 0 0H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M14 3v5h5" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  );
}
