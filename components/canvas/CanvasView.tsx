// キャンバス。
// ・配置・個別移動・位置永続化（個別移動が主）
// ・グループは「枠を掴むと全員が動く」モデル（個別移動はネイティブのまま自由）
// ・接続（スライム→ラベル）、範囲選択（パン/選択モード切替）、Esc/Cmd+A 等の選択 UX
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Background,
  Controls,
  Panel,
  ReactFlow,
  SelectionMode,
  ViewportPortal,
  useEdgesState,
  useNodesState,
  useReactFlow,
  useStore,
  type Edge,
  type EdgeTypes,
  type Node,
  type NodeTypes,
  type OnConnectEnd,
  type OnConnectStart,
  type OnSelectionChangeFunc,
} from '@xyflow/react';
import type { Project, RelationType, Settings } from '@/types';
import {
  addRelation,
  createGroup,
  placeCard,
  removeGroupWithMembers,
  removePlacement,
  ungroup,
  updateCard,
  updateGroup,
  updatePlacementPositions,
  updateViewport,
} from '@/lib/storage';
import { createRelation, findRelationStyle } from '@/lib/relation';
import { debounce } from '@/lib/debounce';
import { CARD_DND_MIME } from '@/lib/dnd';
import { t } from '@/lib/i18n';
import { CardNode, type CardNodeType } from './CardNode';
import { RelationEdge } from './RelationEdge';
import { SlimeConnectionLine } from './SlimeConnectionLine';
import { ConnectionContext } from './connectionContext';

const nodeTypes: NodeTypes = { card: CardNode };
const edgeTypes: EdgeTypes = { relation: RelationEdge };

interface CanvasViewProps {
  project: Project;
  relationTypes: Settings['relationTypes'];
  selectionKey: Settings['selectionKey'];
}

interface PendingRelation {
  source: string;
  target: string;
  x: number;
  y: number;
}

type Mode = 'pan' | 'select';
type Pos = { x: number; y: number };

export function CanvasView({ project, relationTypes, selectionKey }: CanvasViewProps) {
  const [nodes, setNodes, onNodesChange] = useNodesState<CardNodeType>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);
  const { screenToFlowPosition, getNodes } = useReactFlow();

  const wrapperRef = useRef<HTMLDivElement>(null);
  const [connecting, setConnecting] = useState<{ fromNodeId: string | null } | null>(null);
  const [pending, setPending] = useState<PendingRelation | null>(null);
  const [mode, setMode] = useState<Mode>('pan');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // placements にノードを同期（既存ノードの位置・選択状態を保持）
  useEffect(() => {
    setNodes((prev) => {
      const prevById = new Map(prev.map((n) => [n.id, n]));
      return project.placements.map<CardNodeType>((placement) => {
        const existing = prevById.get(placement.card.id);
        return {
          id: placement.card.id,
          type: 'card',
          position: existing ? existing.position : placement.position,
          // 選択を保持しないと、ストレージ更新で再構築されるたびに選択が消える
          selected: existing?.selected ?? false,
          data: { placement, projectId: project.id },
        };
      });
    });
  }, [project, setNodes]);

  useEffect(() => {
    const placedIds = new Set(project.placements.map((p) => p.card.id));
    const next: Edge[] = project.relations
      .filter((r) => placedIds.has(r.source) && placedIds.has(r.target))
      .map((r) => {
        const style = findRelationStyle(relationTypes, r.type);
        return {
          id: r.id,
          source: r.source,
          target: r.target,
          type: 'relation',
          data: { relationType: r.type, projectId: project.id, style },
        };
      });
    setEdges(next);
  }, [project, relationTypes, setEdges]);

  // 位置の永続化は 500ms debounce（複数選択ドラッグの末尾でも取りこぼさず1書き込み）
  const persistPositions = useMemo(
    () =>
      debounce(
        (updates: { cardId: string; position: Pos }[]) =>
          void updatePlacementPositions(project.id, updates),
        500,
      ),
    [project.id],
  );

  const handleSelectionChange = useCallback<OnSelectionChangeFunc>(({ nodes: sel }) => {
    setSelectedIds(sel.map((n) => n.id));
  }, []);

  const persistViewport = useMemo(
    () =>
      debounce(
        (vp: { x: number; y: number; zoom: number }) =>
          void updateViewport(project.id, vp),
        600,
      ),
    [project.id],
  );

  // ドラッグ終了：React Flow が動かした全カード（複数選択含む）をまとめて保存。
  // ※ グループ移動はここでは行わない。グループは枠を掴んで動かす（GroupLayer 側で処理）。
  const onNodeDragStop = useCallback(
    (_e: React.MouseEvent, node: Node, dragged: Node[]) => {
      const ids = new Set<string>([node.id]);
      for (const n of dragged ?? []) ids.add(n.id);
      const all = getNodes();
      const updates: { cardId: string; position: Pos }[] = [];
      for (const id of ids) {
        const n = all.find((x) => x.id === id);
        if (n) updates.push({ cardId: id, position: n.position });
      }
      persistPositions(updates);
    },
    [getNodes, persistPositions],
  );

  const onConnectStart = useCallback<OnConnectStart>((_event, params) => {
    setConnecting({ fromNodeId: params.nodeId ?? null });
  }, []);

  const onConnectEnd = useCallback<OnConnectEnd>((event, connectionState) => {
    setConnecting(null);
    const source = connectionState.fromNode?.id;
    const target = connectionState.toNode?.id;
    if (!source || !target || source === target) return;
    const wrapper = wrapperRef.current?.getBoundingClientRect();
    if (!wrapper) return;
    const pointer = 'changedTouches' in event ? event.changedTouches[0] : event;
    setPending({
      source,
      target,
      x: pointer.clientX - wrapper.left,
      y: pointer.clientY - wrapper.top,
    });
  }, []);

  const confirmRelation = useCallback(
    async (type: RelationType) => {
      if (!pending) return;
      await addRelation(project.id, createRelation(pending.source, pending.target, type));
      setPending(null);
    },
    [pending, project.id],
  );

  const onDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);

  const onDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();
      const cardId = event.dataTransfer.getData(CARD_DND_MIME);
      if (!cardId) return;
      const position = screenToFlowPosition({ x: event.clientX, y: event.clientY });
      void placeCard(project.id, cardId, position);
    },
    [project.id, screenToFlowPosition],
  );

  // 標準キーボードショートカット（入力フィールドにフォーカス中は除外）
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const inField =
        !!target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);
      if (inField) return;
      if (e.key === 'Escape') {
        // すべての選択解除
        setNodes((ns) => ns.map((n) => (n.selected ? { ...n, selected: false } : n)));
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'a') {
        // Cmd/Ctrl+A で全選択（配置カードのみ）
        e.preventDefault();
        setNodes((ns) => ns.map((n) => (n.selected ? n : { ...n, selected: true })));
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [setNodes]);

  // 選択に対する一括操作
  const handleGroup = () => void createGroup(project.id, selectedIds);
  const handleBulkColor = (color: string) => {
    for (const id of selectedIds) void updateCard(id, { color });
  };
  const handleBulkDelete = () => {
    for (const id of selectedIds) void removePlacement(project.id, id);
  };

  return (
    <div ref={wrapperRef} className="relative h-full w-full" onDragOver={onDragOver} onDrop={onDrop}>
      <ConnectionContext.Provider
        value={{ isConnecting: connecting !== null, fromNodeId: connecting?.fromNodeId ?? null }}
      >
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onNodeDragStop={onNodeDragStop}
          onConnectStart={onConnectStart}
          onConnectEnd={onConnectEnd}
          onSelectionChange={handleSelectionChange}
          onMoveEnd={(_e, vp) => persistViewport(vp)}
          panOnDrag={mode === 'pan' ? [0, 1] : [1]}
          selectionOnDrag={mode === 'select'}
          selectionMode={SelectionMode.Partial}
          selectionKeyCode={selectionKey}
          multiSelectionKeyCode={selectionKey}
          defaultViewport={project.canvasViewport}
          minZoom={0.2}
          maxZoom={2}
          deleteKeyCode={null}
          connectionLineComponent={SlimeConnectionLine}
        >
          <Background gap={22} size={1} />
          <Controls showInteractive={false} />
          <GroupLayer project={project} />

          {/* モード切替（パン / 範囲選択） */}
          <Panel position="top-left">
            <div className="flex gap-1 rounded-lg border border-line bg-paper-raised/90 p-1 shadow-sm">
              <ModeButton active={mode === 'pan'} onClick={() => setMode('pan')} label={t('modePan')}>
                <HandIcon />
              </ModeButton>
              <ModeButton active={mode === 'select'} onClick={() => setMode('select')} label={t('modeSelect')}>
                <SelectIcon />
              </ModeButton>
            </div>
          </Panel>

          {/* 選択時の一括操作 */}
          {selectedIds.length > 0 && (
            <Panel position="top-center">
              <div className="flex items-center gap-2 rounded-lg border border-line bg-paper-raised/95 px-2 py-1.5 shadow-md">
                <span className="px-1 text-xs text-ink-soft">
                  {t('selectionCount', String(selectedIds.length))}
                </span>
                {selectedIds.length >= 2 && (
                  <ActionButton onClick={handleGroup}>{t('selectionGroup')}</ActionButton>
                )}
                <label className="flex cursor-pointer items-center gap-1 text-xs text-ink-soft">
                  {t('selectionColor')}
                  <input
                    type="color"
                    onChange={(e) => handleBulkColor(e.target.value)}
                    className="size-6 cursor-pointer rounded border border-line bg-transparent"
                    aria-label={t('selectionColorAria')}
                  />
                </label>
                <ActionButton onClick={handleBulkDelete} danger>
                  {t('selectionDelete')}
                </ActionButton>
              </div>
            </Panel>
          )}
        </ReactFlow>
      </ConnectionContext.Provider>

      {pending && (
        <RelationPicker
          x={pending.x}
          y={pending.y}
          relationTypes={relationTypes}
          onPick={(type) => void confirmRelation(type)}
          onCancel={() => setPending(null)}
        />
      )}
    </div>
  );
}

// グループ枠：ノードの実測位置・サイズからビューポート座標で描画。
// ラベル領域を「掴んで動かす」と全メンバーが一緒に動く（click=改名 と drag=移動 を距離で区別）。
function GroupLayer({ project }: { project: Project }) {
  const nodeLookup = useStore((s) => s.nodeLookup);
  const { getNodes, setNodes, getZoom } = useReactFlow();

  if (project.groups.length === 0) return null;
  const PAD = 14;

  // ラベル領域での pointer 操作：距離しきい値 4px を超えたら drag、超えなければ click=rename
  const beginDrag = (group: { id: string; members: string[]; label: string }) =>
    (e: React.PointerEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const targetEl = e.currentTarget as HTMLElement;
      const startX = e.clientX;
      const startY = e.clientY;
      const zoom = getZoom() || 1;
      const startPositions = new Map<string, Pos>();
      const all = getNodes();
      for (const m of group.members) {
        const n = all.find((x) => x.id === m);
        if (n) startPositions.set(m, { ...n.position });
      }
      let dragging = false;

      const onMove = (mv: PointerEvent) => {
        const dx = mv.clientX - startX;
        const dy = mv.clientY - startY;
        if (!dragging && Math.hypot(dx, dy) > 4) dragging = true;
        if (!dragging) return;
        const fx = dx / zoom;
        const fy = dy / zoom;
        setNodes((ns) =>
          ns.map((n) => {
            const s = startPositions.get(n.id);
            return s ? { ...n, position: { x: s.x + fx, y: s.y + fy } } : n;
          }),
        );
      };
      const onUp = () => {
        document.removeEventListener('pointermove', onMove);
        document.removeEventListener('pointerup', onUp);
        document.removeEventListener('pointercancel', onUp);
        if (dragging) {
          const allNow = getNodes();
          const updates: { cardId: string; position: Pos }[] = [];
          for (const m of group.members) {
            const n = allNow.find((x) => x.id === m);
            if (n) updates.push({ cardId: m, position: n.position });
          }
          void updatePlacementPositions(project.id, updates);
        } else {
          // クリック扱い → 改名
          const next = window.prompt(t('groupNamePrompt'), group.label);
          if (next !== null) {
            const trimmed = next.trim();
            void updateGroup(project.id, group.id, { label: trimmed || group.label });
          }
        }
        targetEl.releasePointerCapture?.(e.pointerId);
      };

      targetEl.setPointerCapture?.(e.pointerId);
      document.addEventListener('pointermove', onMove);
      document.addEventListener('pointerup', onUp);
      document.addEventListener('pointercancel', onUp);
    };

  return (
    <ViewportPortal>
      {project.groups.map((g) => {
        const rects = g.members
          .map((id) => nodeLookup.get(id))
          .filter((n): n is NonNullable<typeof n> => Boolean(n))
          .map((n) => ({
            x: n.internals.positionAbsolute.x,
            y: n.internals.positionAbsolute.y,
            w: n.measured?.width ?? 288,
            h: n.measured?.height ?? 180,
          }));
        if (rects.length === 0) return null;
        const minX = Math.min(...rects.map((r) => r.x)) - PAD;
        const minY = Math.min(...rects.map((r) => r.y)) - PAD - 10;
        const maxX = Math.max(...rects.map((r) => r.x + r.w)) + PAD;
        const maxY = Math.max(...rects.map((r) => r.y + r.h)) + PAD;

        const deleteWithMembers = () => {
          const ok = window.confirm(
            t('groupDeleteWithMembersConfirm', [g.label, String(g.members.length)]),
          );
          if (ok) void removeGroupWithMembers(project.id, g.id);
        };

        return (
          <div
            key={g.id}
            className="pointer-events-none absolute rounded-xl border-2 border-dashed"
            style={{
              transform: `translate(${minX}px, ${minY}px)`,
              width: maxX - minX,
              height: maxY - minY,
              borderColor: g.color,
              background: `${g.color}14`,
            }}
          >
            <div className="pointer-events-auto absolute -top-0.5 left-2 flex -translate-y-1/2 items-center gap-1">
              {/* ラベル：掴んで動かすとグループ移動、クリックなら改名 */}
              <div
                role="button"
                tabIndex={0}
                onPointerDown={beginDrag({ id: g.id, members: g.members, label: g.label })}
                title={t('groupMoveTip')}
                className="cursor-grab rounded px-1.5 py-0.5 text-[10px] font-medium text-paper-raised select-none hover:brightness-110 active:cursor-grabbing"
                style={{ background: g.color }}
              >
                {g.label}
              </div>

              {/* 色変更（ピッカー） */}
              <label
                className="flex size-4 cursor-pointer items-center justify-center rounded-full bg-paper-raised/90 shadow"
                title={t('groupColorTip')}
              >
                <span className="block size-2.5 rounded-full" style={{ background: g.color }} />
                <input
                  type="color"
                  value={g.color}
                  onChange={(e) => void updateGroup(project.id, g.id, { color: e.target.value })}
                  aria-label={t('groupColorAria')}
                  className="sr-only"
                />
              </label>

              {/* 解除（カードは残す） */}
              <button
                type="button"
                onClick={() => void ungroup(project.id, g.id)}
                aria-label={t('groupUngroupAria')}
                title={t('groupUngroupTip')}
                className="flex size-4 items-center justify-center rounded-full bg-ink/70 text-paper-raised hover:bg-ink"
              >
                <span className="text-[10px] leading-none">×</span>
              </button>

              {/* メンバーごと削除 */}
              <button
                type="button"
                onClick={deleteWithMembers}
                aria-label={t('groupDeleteWithMembersAria')}
                title={t('groupDeleteWithMembersTip')}
                className="flex size-4 items-center justify-center rounded-full bg-rel-contradict/85 text-paper-raised hover:bg-rel-contradict"
              >
                <svg viewBox="0 0 24 24" className="size-2.5" fill="none" aria-hidden>
                  <path
                    d="M4 7h16M9 7V5h6v2m-7 0v12a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1V7"
                    stroke="currentColor"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
            </div>
          </div>
        );
      })}
    </ViewportPortal>
  );
}

function ModeButton({
  active,
  onClick,
  label,
  children,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      className={
        'rounded-md p-1.5 transition ' +
        (active ? 'bg-accent/15 text-accent' : 'text-ink-soft hover:bg-paper hover:text-ink')
      }
    >
      {children}
    </button>
  );
}

function ActionButton({
  onClick,
  danger,
  children,
}: {
  onClick: () => void;
  danger?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={
        'rounded-md px-2 py-1 text-xs font-medium transition ' +
        (danger
          ? 'text-rel-contradict hover:bg-rel-contradict/10'
          : 'text-ink hover:bg-paper')
      }
    >
      {children}
    </button>
  );
}

function HandIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" fill="none" aria-hidden>
      <path
        d="M8 11V5.5a1.5 1.5 0 0 1 3 0V11m0 0V4.5a1.5 1.5 0 0 1 3 0V11m0 0V6.5a1.5 1.5 0 0 1 3 0V14c0 3-2 6-6 6s-5-2-6-4l-2-3.5a1.5 1.5 0 0 1 2.6-1.5L8 13"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function SelectIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" fill="none" aria-hidden>
      <rect x="3" y="3" width="18" height="18" rx="2" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 3" />
    </svg>
  );
}

function RelationPicker({
  x,
  y,
  relationTypes,
  onPick,
  onCancel,
}: {
  x: number;
  y: number;
  relationTypes: Settings['relationTypes'];
  onPick: (type: RelationType) => void;
  onCancel: () => void;
}) {
  return (
    <>
      <div className="absolute inset-0 z-40" onClick={onCancel} />
      <div
        className="absolute z-50 flex max-h-72 flex-col gap-1 overflow-y-auto rounded-lg border border-line bg-paper-raised p-1.5 shadow-xl"
        style={{ left: x, top: y, transform: 'translate(-50%, 8px)' }}
      >
        <p className="px-1.5 pb-0.5 pt-1 text-[11px] text-ink-soft">{t('relationPickLabel')}</p>
        {relationTypes.map((rt) => (
          <button
            key={rt.id}
            type="button"
            onClick={() => onPick(rt.id)}
            className="flex items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm text-ink transition hover:bg-paper"
          >
            <span className="size-2.5 rounded-full" style={{ background: rt.color }} />
            {rt.label}
          </button>
        ))}
      </div>
    </>
  );
}
