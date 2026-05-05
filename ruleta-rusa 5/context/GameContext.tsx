import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";

export interface Player {
  id: string;
  name: string;
  shots: number;
}

interface GameContextType {
  players: Player[];
  addPlayer: (name: string) => void;
  removePlayer: (id: string) => void;
  updatePlayerName: (id: string, name: string) => void;
  recordShot: (playerId: string) => void;
  resetShots: () => void;
  currentWinner: Player | null;
  setCurrentWinner: (player: Player | null) => void;
  isSpinning: boolean;
  setIsSpinning: (v: boolean) => void;
}

const GameContext = createContext<GameContextType | undefined>(undefined);

const STORAGE_KEY = "@ruleta_players";

export function GameProvider({ children }: { children: React.ReactNode }) {
  const [players, setPlayers] = useState<Player[]>([]);
  const [currentWinner, setCurrentWinner] = useState<Player | null>(null);
  const [isSpinning, setIsSpinning] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((data) => {
      if (data) {
        try {
          setPlayers(JSON.parse(data));
        } catch {
          // ignore
        }
      }
    });
  }, []);

  const persist = useCallback((updatedPlayers: Player[]) => {
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updatedPlayers));
  }, []);

  const addPlayer = useCallback(
    (name: string) => {
      const newPlayer: Player = {
        id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
        name: name.trim(),
        shots: 0,
      };
      setPlayers((prev) => {
        const updated = [...prev, newPlayer];
        persist(updated);
        return updated;
      });
    },
    [persist]
  );

  const removePlayer = useCallback(
    (id: string) => {
      setPlayers((prev) => {
        const updated = prev.filter((p) => p.id !== id);
        persist(updated);
        return updated;
      });
    },
    [persist]
  );

  const updatePlayerName = useCallback(
    (id: string, name: string) => {
      setPlayers((prev) => {
        const updated = prev.map((p) => (p.id === id ? { ...p, name } : p));
        persist(updated);
        return updated;
      });
    },
    [persist]
  );

  const recordShot = useCallback(
    (playerId: string) => {
      setPlayers((prev) => {
        const updated = prev.map((p) =>
          p.id === playerId ? { ...p, shots: p.shots + 1 } : p
        );
        persist(updated);
        return updated;
      });
    },
    [persist]
  );

  const resetShots = useCallback(() => {
    setPlayers((prev) => {
      const updated = prev.map((p) => ({ ...p, shots: 0 }));
      persist(updated);
      return updated;
    });
  }, [persist]);

  return (
    <GameContext.Provider
      value={{
        players,
        addPlayer,
        removePlayer,
        updatePlayerName,
        recordShot,
        resetShots,
        currentWinner,
        setCurrentWinner,
        isSpinning,
        setIsSpinning,
      }}
    >
      {children}
    </GameContext.Provider>
  );
}

export function useGame() {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error("useGame must be used within GameProvider");
  return ctx;
}
