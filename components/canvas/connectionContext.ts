// エッジ接続のドラッグ中かどうかを CardNode に伝えるためのコンテキスト。
// 接続中は各カードに全面のターゲットハンドルを有効化し、どこでドロップしても繋げられるようにする。
import { createContext, useContext } from 'react';

export interface ConnectionState {
  isConnecting: boolean;
  fromNodeId: string | null; // 接続を開始したカードの id
}

export const ConnectionContext = createContext<ConnectionState>({
  isConnecting: false,
  fromNodeId: null,
});

export function useConnectionState(): ConnectionState {
  return useContext(ConnectionContext);
}
