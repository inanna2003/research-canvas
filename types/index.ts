// ResearchCanvas の全型定義（設計書 §4 データモデル）

export type CardType = 'web' | 'pdf' | 'paper' | 'note';

// 収集した1件の情報（Webページ / PDF / 論文）を表すカード本体
export interface Card {
  id: string; // UUID
  type: CardType;
  url: string;
  title: string;
  favicon?: string; // URL のまま保存（data URL 化しない。容量節約のため）

  // 保存方法によって入る内容が変わる
  selectedText?: string; // 選択テキスト保存時
  ogDescription?: string; // OGP / description
  ogImage?: string; // OGP 画像 URL

  // 論文カード専用（Semantic Scholar から取得：Phase 3）
  doi?: string;
  authors?: string[];
  journal?: string;
  year?: number;
  abstract?: string;
  citationCount?: number;

  memo?: string; // ユーザーの自由メモ
  color?: string; // カードの色（任意。未設定なら既定の見た目）
  savedAt: string; // ISO 8601
}

// 関係種別の id。既定は support/contradict/reference/pending だが、ユーザーが追加できる。
export type RelationType = string;

// エッジ。接続点は保存せず、レンダリング時に矩形交点で動的に決める（設計書 §4）
export interface Relation {
  id: string;
  source: string; // Placement 内の Card.id
  target: string; // Placement 内の Card.id
  type: RelationType;
}

// キャンバスに配置されたカード（本体を内包する）
export interface Placement {
  card: Card;
  position: { x: number; y: number };
}

export interface Project {
  id: string;
  name: string;
  placements: Placement[];
  relations: Relation[];
  groups: Group[]; // 範囲選択でまとめたカード群
  canvasViewport: { x: number; y: number; zoom: number };
  createdAt: string;
}

// グループ（複数カードをまとめて移動・視覚化する）
export interface Group {
  id: string;
  label: string;
  color: string;
  members: string[]; // 配置カードの Card.id
}

// chrome.storage.local に保存する全体スキーマ
export interface LocalStorage {
  toolbox: Card[]; // 道具箱（全プロジェクト共有）
  projects: Project[];
  activeProjectId: string;
}

// 線種（実線/破線/点線）
export type DashStyle = 'solid' | 'dashed' | 'dotted';

// 矢印（終点マーカー）の種類
export type ArrowStyle = 'none' | 'arrow' | 'arrowclosed' | 'circle' | 'diamond';

// 関係種別ごとの見た目（id・名前・色・線種・矢印）。ユーザーが設定で追加/変更できる。
// 矢印は 始点 / 終点 それぞれ独立に種類を選べる。
export interface RelationStyle {
  id: RelationType;
  label: string;
  color: string;
  dash: DashStyle;
  arrowStart: ArrowStyle;
  arrowEnd: ArrowStyle;
}

// chrome.storage.sync に保存する設定
export interface Settings {
  pdfOpenMode: 'pip' | 'tab';
  relationTypes: RelationStyle[];
  // 範囲選択（ドラッグ）と追加選択（クリック）の修飾キー
  selectionKey: 'Shift' | 'Control' | 'Meta' | 'Alt';
}

export interface SyncStorage {
  settings: Settings;
}
