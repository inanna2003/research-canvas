// プロジェクト関連の純粋関数。
import type { Project } from '@/types';

// 新規プロジェクトを生成する。
export function createProject(name: string): Project {
  return {
    id: crypto.randomUUID(),
    name,
    placements: [],
    relations: [],
    groups: [],
    canvasViewport: { x: 0, y: 0, zoom: 1 },
    createdAt: new Date().toISOString(),
  };
}

// 指定したカードを source / target に持つ relation を取り除く。
// 配置カードを削除したときに dangling edge が残らないようにするための整合処理。
export function cleanupRelationsForCard(project: Project, cardId: string): void {
  project.relations = project.relations.filter(
    (relation) => relation.source !== cardId && relation.target !== cardId,
  );
}

// 配置カード削除時に、グループのメンバーからも取り除く。
// メンバーが1枚以下になったグループは解散する。
export function cleanupGroupsForCard(project: Project, cardId: string): void {
  for (const group of project.groups) {
    group.members = group.members.filter((m) => m !== cardId);
  }
  project.groups = project.groups.filter((g) => g.members.length >= 2);
}
