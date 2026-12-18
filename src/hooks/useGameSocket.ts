import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  ClientRoomState,
  ClientToServerMessage,
  PlayMode,
  PlayerCount,
  ServerToClientMessage,
} from '../../shared/gameTypes';

const SESSION_STORAGE_KEY = 'pudding_hunt_session_v1';

interface SavedSession {
  roomCode: string;
  playerId: string;
  playerToken: string;
}

export function useGameSocket() {
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);
  const queueRef = useRef<ClientToServerMessage[]>([]);

  const [connected, setConnected] = useState(false);
  const [roomState, setRoomState] = useState<ClientRoomState | null>(null);
  const [passStates, setPassStates] = useState<Record<string, ClientRoomState> | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [reconnecting, setReconnecting] = useState(false);

  const sendMessage = useCallback((msg: ClientToServerMessage) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(msg));
    } else {
      queueRef.current.push(msg);
    }
  }, []);

  const clearSavedSession = useCallback(() => {
    try {
      localStorage.removeItem(SESSION_STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
  }, []);

  const connect = useCallback(() => {
    if (
      wsRef.current &&
      (wsRef.current.readyState === WebSocket.OPEN ||
        wsRef.current.readyState === WebSocket.CONNECTING)
    ) {
      return;
    }

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws`;
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      setConnected(true);
      setReconnecting(false);

      if (queueRef.current.length > 0) {
        const pending = [...queueRef.current];
        queueRef.current = [];
        for (const item of pending) {
          ws.send(JSON.stringify(item));
        }
      } else {
        try {
          const raw = localStorage.getItem(SESSION_STORAGE_KEY);
          if (raw) {
            const saved = JSON.parse(raw) as SavedSession;
            if (saved.roomCode && saved.playerToken) {
              ws.send(
                JSON.stringify({
                  type: 'reconnect_room',
                  roomCode: saved.roomCode,
                  playerToken: saved.playerToken,
                } satisfies ClientToServerMessage)
              );
            }
          }
        } catch {
          // ignore
        }
      }
    };

    ws.onmessage = (event) => {
      let msg: ServerToClientMessage;
      try {
        msg = JSON.parse(event.data as string) as ServerToClientMessage;
      } catch {
        return;
      }

      if (msg.type === 'session_established') {
        try {
          localStorage.setItem(
            SESSION_STORAGE_KEY,
            JSON.stringify({
              roomCode: msg.roomCode,
              playerId: msg.playerId,
              playerToken: msg.playerToken,
            } satisfies SavedSession)
          );
        } catch {
          // ignore
        }
        setErrorMsg(null);
      } else if (msg.type === 'state_sync') {
        setRoomState(msg.state);
        setPassStates(msg.passStates || null);
        setErrorMsg(null);
      } else if (msg.type === 'error') {
        setErrorMsg(msg.message);
        if (msg.message.includes('セッションが終了') || msg.message.includes('見つかりません')) {
          clearSavedSession();
        }
      }
    };

    ws.onclose = () => {
      setConnected(false);
      wsRef.current = null;
      setReconnecting(true);
      if (reconnectTimerRef.current !== null) {
        window.clearTimeout(reconnectTimerRef.current);
      }
      reconnectTimerRef.current = window.setTimeout(() => {
        connect();
      }, 1500);
    };

    ws.onerror = () => {
      ws.close();
    };
  }, [clearSavedSession]);

  useEffect(() => {
    connect();
    return () => {
      if (reconnectTimerRef.current !== null) {
        window.clearTimeout(reconnectTimerRef.current);
      }
      wsRef.current?.close();
    };
  }, [connect]);

  const createRoom = useCallback(
    (
      playerName: string,
      playMode: PlayMode,
      playerCount: PlayerCount = 3,
      extraNames?: string[]
    ) => {
      setErrorMsg(null);
      sendMessage({ type: 'create_room', playerName, playMode, playerCount, extraNames });
    },
    [sendMessage]
  );

  const joinRoom = useCallback(
    (roomCode: string, playerName: string) => {
      setErrorMsg(null);
      sendMessage({ type: 'join_room', roomCode, playerName });
    },
    [sendMessage]
  );

  const leaveRoom = useCallback(() => {
    sendMessage({ type: 'leave_room' });
    clearSavedSession();
    setRoomState(null);
    setPassStates(null);
    setErrorMsg(null);
  }, [sendMessage, clearSavedSession]);

  const dismissError = useCallback(() => {
    setErrorMsg(null);
  }, []);

  return {
    connected,
    reconnecting,
    roomState,
    passStates,
    errorMsg,
    dismissError,
    createRoom,
    joinRoom,
    leaveRoom,
    sendMessage,
  };
}
