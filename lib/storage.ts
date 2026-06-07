// chrome.storage.local の読み書きをまとめるラッパー。
//
// Service Worker はインメモリ状態を持てない（再起動で消える）ため、
// すべての操作は「読み込み → 変更 → 書き戻し」で chrome.storage.local を直接更新する。
// 単一ユーザー前提のため read-modify-write の競合は実用上問題にならない。
import type {
  ArrowStyle,
  Card,
  LocalStorage,
  Project,
  Relation,
  RelationStyle,
  Settings,
} from '@/types';
import { cleanupGroupsForCard, cleanupRelationsForCard, createProject } from '@/lib/project';
import { DEFAULT_RELATION_TYPES } from '@/lib/relation';

// chrome.storage.local 全体を読み込む。
// プロジェクトが未初期化ならデフォルトプロジェクトを作って永続化する。
export async function loadLocal(): Promise<LocalStorage> {
  const raw = (await chrome.storage.local.get(null)) as Partial<LocalStorage>;
  // 各プロジェクトに必須配列を補完して防御的に正規化する（古い保存形式や欠損に強くする）
  const state: LocalStorage = {
    toolbox: raw.toolbox ?? [],
    projects: (raw.projects ?? []).map((p) => ({
      ...p,
      placements: p.placements ?? [],
      relations: p.relations ?? [],
      groups: p.groups ?? [],
      canvasViewport: p.canvasViewport ?? { x: 0, y: 0, zoom: 1 },
    })),
    activeProjectId: raw.activeProjectId ?? '',
  };

  // 初回起動時：デフォルトプロジェクトを自動作成する（設計書 §5-4）
  if (state.projects.length === 0) {
    const defaultProject = createProject('デフォルト');
    state.projects = [defaultProject];
    state.activeProjectId = defaultProject.id;
    await chrome.storage.local.set(state);
    return state;
  }

  // activeProjectId が壊れている場合は先頭プロジェクトにフォールバックする
  if (!state.projects.some((p) => p.id === state.activeProjectId)) {
    state.activeProjectId = state.projects[0].id;
    await chrome.storage.local.set({ activeProjectId: state.activeProjectId });
  }

  return state;
}

// 読み込み → mutator で変更 → 書き戻し、の共通処理。
// 直列化して read-modify-write の競合（連続操作・複数タブ）でデータが壊れるのを防ぐ。
let writeChain: Promise<unknown> = Promise.resolve();

async function update(
  mutator: (state: LocalStorage) => void,
): Promise<LocalStorage> {
  const run = writeChain.then(async () => {
    const state = await loadLocal();
    mutator(state);
    await chrome.storage.local.set(state);
    return state;
  });
  // 失敗してもチェーンを止めない
  writeChain = run.catch(() => undefined);
  return run;
}

// 道具箱の先頭にカードを追加する（新しいものが上に来る）。
export async function addCardToToolbox(card: Card): Promise<void> {
  await update((state) => {
    state.toolbox.unshift(card);
  });
}

// 空のメモカード（type: 'note'）を道具箱に追加する。
export async function addNoteCard(): Promise<void> {
  // 動的 import で chrome.i18n のロード順を回避（lib/i18n は副作用なし）
  const { t } = await import('./i18n');
  const card: Card = {
    id: crypto.randomUUID(),
    type: 'note',
    url: '',
    title: t('noteDefaultTitle'),
    memo: '',
    savedAt: new Date().toISOString(),
  };
  await addCardToToolbox(card);
}

// カードの任意フィールドを更新する。道具箱・全プロジェクトの placements を横断して探す。
export async function updateCard(
  cardId: string,
  patch: Partial<Card>,
): Promise<void> {
  await update((state) => {
    const inToolbox = state.toolbox.find((c) => c.id === cardId);
    if (inToolbox) {
      Object.assign(inToolbox, patch);
      return;
    }
    for (const project of state.projects) {
      const placement = project.placements.find((p) => p.card.id === cardId);
      if (placement) {
        Object.assign(placement.card, patch);
        return;
      }
    }
  });
}

// 道具箱からカードを削除する。
export async function removeCardFromToolbox(cardId: string): Promise<void> {
  await update((state) => {
    state.toolbox = state.toolbox.filter((c) => c.id !== cardId);
  });
}

// 道具箱から複数カードをまとめて削除する。
export async function removeCardsFromToolbox(cardIds: string[]): Promise<void> {
  if (cardIds.length === 0) return;
  const ids = new Set(cardIds);
  await update((state) => {
    state.toolbox = state.toolbox.filter((c) => !ids.has(c.id));
  });
}

// 道具箱を空にする。
export async function clearToolbox(): Promise<void> {
  await update((state) => {
    state.toolbox = [];
  });
}

// 道具箱のカードをキャンバスへ配置する。
// 道具箱から取り除き、対象プロジェクトの placements に位置付きで追加する。
export async function placeCard(
  projectId: string,
  cardId: string,
  position: { x: number; y: number },
): Promise<void> {
  await update((state) => {
    const index = state.toolbox.findIndex((c) => c.id === cardId);
    if (index === -1) return; // 既に配置済みなどの場合は何もしない
    const project = findProject(state, projectId);
    if (!project) return;
    const [card] = state.toolbox.splice(index, 1);
    project.placements.push({ card, position });
  });
}

// 配置済みカードの位置を更新する（呼び出し側で debounce すること）。
export async function updatePlacementPosition(
  projectId: string,
  cardId: string,
  position: { x: number; y: number },
): Promise<void> {
  await update((state) => {
    const project = findProject(state, projectId);
    const placement = project?.placements.find((p) => p.card.id === cardId);
    if (placement) placement.position = position;
  });
}

// 配置済みカードをキャンバスから削除する。
// 同時に、そのカードを参照する relation も掃除して整合性を保つ。
export async function removePlacement(
  projectId: string,
  cardId: string,
): Promise<void> {
  await update((state) => {
    const project = findProject(state, projectId);
    if (!project) return;
    project.placements = project.placements.filter(
      (p) => p.card.id !== cardId,
    );
    cleanupRelationsForCard(project, cardId);
    cleanupGroupsForCard(project, cardId);
  });
}

// 複数カードの位置をまとめて更新する（複数選択ドラッグ／グループ移動の保存用・1書き込み）。
export async function updatePlacementPositions(
  projectId: string,
  updates: { cardId: string; position: { x: number; y: number } }[],
): Promise<void> {
  if (updates.length === 0) return;
  await update((state) => {
    const project = findProject(state, projectId);
    if (!project) return;
    const map = new Map(updates.map((u) => [u.cardId, u.position]));
    for (const placement of project.placements) {
      const pos = map.get(placement.card.id);
      if (pos) placement.position = pos;
    }
  });
}

// 選択カードからグループを作る（2枚以上）。
export async function createGroup(
  projectId: string,
  members: string[],
  color = '#8a5a2b',
): Promise<void> {
  if (members.length < 2) return;
  const { t } = await import('./i18n');
  await update((state) => {
    const project = findProject(state, projectId);
    if (!project) return;
    project.groups.push({
      id: crypto.randomUUID(),
      label: t('groupDefaultName'),
      color,
      members: [...new Set(members)],
    });
  });
}

// グループを解散する。
export async function ungroup(
  projectId: string,
  groupId: string,
): Promise<void> {
  await update((state) => {
    const project = findProject(state, projectId);
    if (project) project.groups = project.groups.filter((g) => g.id !== groupId);
  });
}

// グループの任意フィールド（名前/色等）を更新する。
export async function updateGroup(
  projectId: string,
  groupId: string,
  patch: Partial<{ label: string; color: string }>,
): Promise<void> {
  await update((state) => {
    const project = findProject(state, projectId);
    const group = project?.groups.find((g) => g.id === groupId);
    if (group) Object.assign(group, patch);
  });
}

// グループとそのメンバーカードをキャンバスから一括削除する。
// 関連する relation・他グループからのメンバー参照も整合させる。
export async function removeGroupWithMembers(
  projectId: string,
  groupId: string,
): Promise<void> {
  await update((state) => {
    const project = findProject(state, projectId);
    if (!project) return;
    const group = project.groups.find((g) => g.id === groupId);
    if (!group) return;
    const memberIds = new Set(group.members);
    project.placements = project.placements.filter(
      (p) => !memberIds.has(p.card.id),
    );
    for (const cardId of memberIds) {
      cleanupRelationsForCard(project, cardId);
    }
    project.groups = project.groups.filter((g) => g.id !== groupId);
    for (const cardId of memberIds) {
      cleanupGroupsForCard(project, cardId);
    }
  });
}

// カードのメモを更新する。道具箱・全プロジェクトの placements を横断して探す。
export async function updateCardMemo(
  cardId: string,
  memo: string,
): Promise<void> {
  await update((state) => {
    const inToolbox = state.toolbox.find((c) => c.id === cardId);
    if (inToolbox) {
      inToolbox.memo = memo;
      return;
    }
    for (const project of state.projects) {
      const placement = project.placements.find((p) => p.card.id === cardId);
      if (placement) {
        placement.card.memo = memo;
        return;
      }
    }
  });
}

// プロジェクトに relation（エッジ）を追加する。
export async function addRelation(
  projectId: string,
  relation: Relation,
): Promise<void> {
  await update((state) => {
    const project = findProject(state, projectId);
    project?.relations.push(relation);
  });
}

// relation を削除する。
export async function removeRelation(
  projectId: string,
  relationId: string,
): Promise<void> {
  await update((state) => {
    const project = findProject(state, projectId);
    if (!project) return;
    project.relations = project.relations.filter((r) => r.id !== relationId);
  });
}

// キャンバスの表示位置・ズーム（ビューポート）を保存する。
export async function updateViewport(
  projectId: string,
  viewport: { x: number; y: number; zoom: number },
): Promise<void> {
  await update((state) => {
    const project = findProject(state, projectId);
    if (project) project.canvasViewport = viewport;
  });
}

// アクティブプロジェクトを切り替える。
export async function setActiveProject(projectId: string): Promise<void> {
  await update((state) => {
    if (state.projects.some((p) => p.id === projectId)) {
      state.activeProjectId = projectId;
    }
  });
}

// 配置済みカードをディープコピーして道具箱に追加する（設計書 §4）。
// 新しい id を発行する。元の placement はキャンバスに残す。
export async function copyPlacementToToolbox(
  projectId: string,
  cardId: string,
): Promise<void> {
  await update((state) => {
    const project = findProject(state, projectId);
    const placement = project?.placements.find((p) => p.card.id === cardId);
    if (!placement) return;
    const copy: Card = {
      ...structuredClone(placement.card),
      id: crypto.randomUUID(),
      savedAt: new Date().toISOString(),
    };
    state.toolbox.unshift(copy);
  });
}

// 新規プロジェクトを作成してアクティブにする。
export async function createAndActivateProject(name: string): Promise<string> {
  const project = createProject(name);
  await update((state) => {
    state.projects.push(project);
    state.activeProjectId = project.id;
  });
  return project.id;
}

// プロジェクト名を変更する。
export async function renameProject(
  projectId: string,
  name: string,
): Promise<void> {
  await update((state) => {
    const project = findProject(state, projectId);
    if (project) project.name = name;
  });
}

// プロジェクトを削除する。最後の1つを消した場合はデフォルトを作り直す。
export async function deleteProject(projectId: string): Promise<void> {
  await update((state) => {
    state.projects = state.projects.filter((p) => p.id !== projectId);
    if (state.projects.length === 0) {
      const fallback = createProject('デフォルト');
      state.projects.push(fallback);
      state.activeProjectId = fallback.id;
    } else if (!state.projects.some((p) => p.id === state.activeProjectId)) {
      state.activeProjectId = state.projects[0].id;
    }
  });
}

// 設定（chrome.storage.sync）。
export const DEFAULT_SETTINGS: Settings = {
  pdfOpenMode: 'tab',
  relationTypes: DEFAULT_RELATION_TYPES,
  selectionKey: 'Shift',
};

export async function loadSettings(): Promise<Settings> {
  const raw = (await chrome.storage.sync.get('settings')) as {
    settings?: Partial<Settings> & {
      // 旧フィールド（後方互換用）
      relationTypes?: Array<Partial<Settings['relationTypes'][number]> & { arrow?: ArrowStyle }>;
    };
  };
  const stored = raw.settings ?? {};
  // 後方互換のため、各要素には旧フィールド `arrow` も許容する型として扱う
  type LooseRel = Partial<RelationStyle> & { arrow?: ArrowStyle };
  const source: LooseRel[] =
    Array.isArray(stored.relationTypes) && stored.relationTypes.length > 0
      ? stored.relationTypes
      : DEFAULT_RELATION_TYPES;
  // 旧形式（単一 arrow）からの自動マイグレーション含む防御的正規化
  const relationTypes: RelationStyle[] = source.map((t) => ({
    id: t?.id ?? crypto.randomUUID(),
    label: t?.label ?? '',
    color: t?.color ?? '#8a5a2b',
    dash: t?.dash ?? 'solid',
    arrowStart: t?.arrowStart ?? 'none',
    arrowEnd: t?.arrowEnd ?? t?.arrow ?? 'arrowclosed',
  }));
  return {
    pdfOpenMode: stored.pdfOpenMode ?? DEFAULT_SETTINGS.pdfOpenMode,
    selectionKey: stored.selectionKey ?? DEFAULT_SETTINGS.selectionKey,
    relationTypes,
  };
}

// 設定を保存する（chrome.storage.sync）。
export async function saveSettings(settings: Settings): Promise<void> {
  await chrome.storage.sync.set({ settings });
}

function findProject(
  state: LocalStorage,
  projectId: string,
): Project | undefined {
  return state.projects.find((p) => p.id === projectId);
}
