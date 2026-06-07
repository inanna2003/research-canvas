// 設定パネル。
// ・PDF のデフォルト表示方法（別タブ / PiP）
// ・選択の修飾キー
// ・関係種別の 追加・削除、各種別の 名前・色・線種・始点/終点の矢印 の変更
// キャンバス内インラインと options ページの両方で使う共通コンポーネント。
import { useEffect, useState } from 'react';
import type { ArrowStyle, DashStyle, RelationStyle, Settings } from '@/types';
import { DEFAULT_SETTINGS, loadSettings, saveSettings } from '@/lib/storage';
import { dashArray } from '@/lib/relation';
import { t } from '@/lib/i18n';
import { KOFI_URL } from '@/lib/kofi';
import { ARROW_OPTIONS, ArrowMarkerDef } from '@/components/canvas/arrowMarker';

const DASH_OPTIONS: { value: DashStyle; key: string }[] = [
  { value: 'solid', key: 'dashSolid' },
  { value: 'dashed', key: 'dashDashed' },
  { value: 'dotted', key: 'dashDotted' },
];

// 矢印オプションラベルの i18n キー対応
const ARROW_LABEL_KEYS: Record<ArrowStyle, string> = {
  arrowclosed: 'arrowFilled',
  arrow: 'arrowLine',
  circle: 'arrowCircle',
  diamond: 'arrowDiamond',
  none: 'arrowNone',
};

export function SettingsPanel() {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    void loadSettings().then(setSettings);
  }, []);

  const setPdfMode = (mode: Settings['pdfOpenMode']) =>
    setSettings((s) => ({ ...s, pdfOpenMode: mode }));

  const updateType = (id: string, patch: Partial<RelationStyle>) =>
    setSettings((s) => ({
      ...s,
      relationTypes: s.relationTypes.map((rt) =>
        rt.id === id ? { ...rt, ...patch } : rt,
      ),
    }));

  const addType = () =>
    setSettings((s) => ({
      ...s,
      relationTypes: [
        ...s.relationTypes,
        {
          id: crypto.randomUUID(),
          label: t('settingsNewTypeName'),
          color: '#8a5a2b',
          dash: 'solid',
          arrowStart: 'none',
          arrowEnd: 'arrowclosed',
        },
      ],
    }));

  const removeType = (id: string) =>
    setSettings((s) => ({
      ...s,
      relationTypes: s.relationTypes.filter((rt) => rt.id !== id),
    }));

  const onSave = async () => {
    await saveSettings(settings);
    setSaved(true);
    setTimeout(() => setSaved(false), 1600);
  };

  return (
    <div className="mx-auto max-w-2xl px-8 py-8">
      <h1 className="font-display text-2xl font-semibold tracking-tight text-ink">
        {t('settingsTitle')}
      </h1>

      <section className="mt-8">
        <h2 className="text-sm font-semibold text-ink">{t('settingsPdfTitle')}</h2>
        <p className="mt-1 text-xs text-ink-soft">{t('settingsPdfDesc')}</p>
        <div className="mt-3 flex gap-2">
          <ModeButton
            active={settings.pdfOpenMode === 'tab'}
            onClick={() => setPdfMode('tab')}
            title={t('settingsPdfTab')}
            desc={t('settingsPdfTabDesc')}
          />
          <ModeButton
            active={settings.pdfOpenMode === 'pip'}
            onClick={() => setPdfMode('pip')}
            title={t('settingsPdfPip')}
            desc={t('settingsPdfPipDesc')}
          />
        </div>
      </section>

      <section className="mt-8">
        <h2 className="text-sm font-semibold text-ink">{t('settingsSelectionKeyTitle')}</h2>
        <p className="mt-1 text-xs text-ink-soft">{t('settingsSelectionKeyDesc')}</p>
        <select
          value={settings.selectionKey}
          onChange={(e) =>
            setSettings((s) => ({
              ...s,
              selectionKey: e.target.value as Settings['selectionKey'],
            }))
          }
          aria-label={t('settingsSelectionKeyTitle')}
          className="mt-3 rounded-md border border-line bg-paper px-2 py-1.5 text-sm text-ink focus:border-accent/50 focus:outline-none"
        >
          <option value="Shift">Shift</option>
          <option value="Control">Control</option>
          <option value="Meta">Meta</option>
          <option value="Alt">Alt</option>
        </select>
      </section>

      <section className="mt-8">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-ink">{t('settingsRelationsTitle')}</h2>
          <button
            type="button"
            onClick={addType}
            className="rounded-md border border-line bg-paper-raised px-2.5 py-1 text-xs font-medium text-ink transition hover:border-accent/40"
          >
            {t('settingsAddType')}
          </button>
        </div>
        <p className="mt-1 text-xs text-ink-soft">{t('settingsRelationsDesc')}</p>

        <div className="mt-3 flex flex-col gap-2">
          {settings.relationTypes.map((rt) => (
            <div
              key={rt.id}
              className="flex flex-wrap items-center gap-3 rounded-lg border border-line bg-paper-raised px-3 py-2"
            >
              <input
                type="color"
                value={rt.color}
                onChange={(e) => updateType(rt.id, { color: e.target.value })}
                aria-label={t('settingsTypeColorAria')}
                className="size-8 shrink-0 cursor-pointer rounded border border-line bg-transparent"
              />
              <input
                type="text"
                value={rt.label}
                onChange={(e) => updateType(rt.id, { label: e.target.value })}
                aria-label={t('settingsTypeNameAria')}
                className="w-28 rounded-md border border-line bg-paper px-2 py-1.5 text-sm text-ink focus:border-accent/50 focus:outline-none"
              />
              <select
                value={rt.dash}
                onChange={(e) => updateType(rt.id, { dash: e.target.value as DashStyle })}
                aria-label={t('settingsTypeDashAria')}
                className="rounded-md border border-line bg-paper px-2 py-1.5 text-sm text-ink focus:border-accent/50 focus:outline-none"
              >
                {DASH_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {t(o.key)}
                  </option>
                ))}
              </select>
              <select
                value={rt.arrowStart}
                onChange={(e) =>
                  updateType(rt.id, { arrowStart: e.target.value as ArrowStyle })
                }
                aria-label={t('settingsTypeArrowStartAria')}
                title={t('settingsTypeArrowStartAria')}
                className="rounded-md border border-line bg-paper px-2 py-1.5 text-sm text-ink focus:border-accent/50 focus:outline-none"
              >
                {ARROW_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {t('arrowStartPrefix')}
                    {t(ARROW_LABEL_KEYS[o.value])}
                  </option>
                ))}
              </select>
              <select
                value={rt.arrowEnd}
                onChange={(e) =>
                  updateType(rt.id, { arrowEnd: e.target.value as ArrowStyle })
                }
                aria-label={t('settingsTypeArrowEndAria')}
                title={t('settingsTypeArrowEndAria')}
                className="rounded-md border border-line bg-paper px-2 py-1.5 text-sm text-ink focus:border-accent/50 focus:outline-none"
              >
                {ARROW_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {t('arrowEndPrefix')}
                    {t(ARROW_LABEL_KEYS[o.value])}
                  </option>
                ))}
              </select>
              <svg width="84" height="16" className="ml-auto shrink-0" aria-hidden>
                <defs>
                  {rt.arrowStart !== 'none' && (
                    <ArrowMarkerDef id={`prev-start-${rt.id}`} arrow={rt.arrowStart} color={rt.color} />
                  )}
                  {rt.arrowEnd !== 'none' && (
                    <ArrowMarkerDef id={`prev-end-${rt.id}`} arrow={rt.arrowEnd} color={rt.color} />
                  )}
                </defs>
                <line
                  x1="6"
                  y1="8"
                  x2="78"
                  y2="8"
                  stroke={rt.color}
                  strokeWidth="2"
                  strokeDasharray={dashArray(rt.dash)}
                  markerStart={rt.arrowStart === 'none' ? undefined : `url(#prev-start-${rt.id})`}
                  markerEnd={rt.arrowEnd === 'none' ? undefined : `url(#prev-end-${rt.id})`}
                />
              </svg>
              <button
                type="button"
                aria-label={t('settingsTypeDeleteAria')}
                title={t('settingsTypeDeleteTip')}
                onClick={() => removeType(rt.id)}
                className="shrink-0 rounded p-1 text-ink-soft transition hover:text-rel-contradict"
              >
                <svg viewBox="0 0 24 24" className="size-4" fill="none" aria-hidden>
                  <path
                    d="M4 7h16M9 7V5h6v2m-7 0v12a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1V7"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
            </div>
          ))}
          {settings.relationTypes.length === 0 && (
            <p className="text-xs text-ink-soft">{t('settingsNoTypes')}</p>
          )}
        </div>
      </section>

      <div className="mt-8 flex items-center gap-3">
        <button
          type="button"
          onClick={() => void onSave()}
          className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-paper-raised shadow-sm transition hover:brightness-110"
        >
          {t('settingsSave')}
        </button>
        {saved && (
          <span className="text-sm font-medium" style={{ color: '#2f7d4f' }}>
            {t('settingsSaved')}
          </span>
        )}
      </div>

      {/* Ko-fi（公開向け）。設定の末尾に控えめに配置 */}
      <div className="mt-12 border-t border-line pt-6">
        <a
          href={KOFI_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 rounded-full bg-[#ff5e5b] px-4 py-2 text-sm font-medium text-paper-raised shadow-sm transition hover:brightness-110"
        >
          ☕ {t('kofiCta')}
        </a>
      </div>
    </div>
  );
}

function ModeButton({
  active,
  onClick,
  title,
  desc,
}: {
  active: boolean;
  onClick: () => void;
  title: string;
  desc: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={
        'flex-1 rounded-lg border px-3 py-2.5 text-left transition ' +
        (active
          ? 'border-accent bg-accent/10'
          : 'border-line bg-paper-raised hover:border-accent/40')
      }
    >
      <div className="text-sm font-medium text-ink">{title}</div>
      <div className="mt-0.5 text-[11px] text-ink-soft">{desc}</div>
    </button>
  );
}
