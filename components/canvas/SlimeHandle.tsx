// スライム型ハンドル（設計書 §5-3）。
// カードの縁にカーソルが近づいたとき、その最近傍点に出現する円形の接続開始ハンドル。
//
// 重要：このハンドルは常時マウントしておき（押下中に消えると接続ドラッグが壊れるため）、
// 位置（left/top）・可視（opacity）・操作可否（pointer-events）だけを切り替える。
// 当たり判定を広めに取りつつ、見た目の丸は中央に小さく描く。
import { Handle, Position } from '@xyflow/react';

interface SlimeHandleProps {
  x: number; // ノード内ローカル座標（縁上の点）
  y: number;
  visible: boolean; // 見た目を出すか
  grabbable: boolean; // 接続開始のために掴めるか
}

export function SlimeHandle({ x, y, visible, grabbable }: SlimeHandleProps) {
  return (
    <Handle
      id="slime"
      type="source"
      position={Position.Top}
      style={{
        position: 'absolute',
        left: x,
        top: y,
        transform: 'translate(-50%, -50%)',
        width: 30,
        height: 30,
        minWidth: 30,
        minHeight: 30,
        background: 'transparent',
        border: 'none',
        borderRadius: '9999px',
        pointerEvents: grabbable ? 'auto' : 'none',
        opacity: visible ? 1 : 0,
        zIndex: 20,
        cursor: 'crosshair',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        transition: 'opacity 90ms ease',
      }}
    >
      {/* 見た目の丸（当たり判定はハンドル本体側で広く取る） */}
      <span
        style={{
          width: 16,
          height: 16,
          borderRadius: '9999px',
          background: 'var(--color-accent)',
          border: '2px solid var(--color-paper-raised)',
          boxShadow: '0 1px 5px rgba(33, 28, 23, 0.35)',
          pointerEvents: 'none',
        }}
      />
    </Handle>
  );
}
