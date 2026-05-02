import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

export interface FavoritePlace {
  id: string;
  name: string;
  address: string;
}

interface FavoritesContextType {
  favorites: FavoritePlace[];
  addFavorite: (name: string, address: string) => Promise<void>;
  removeFavorite: (id: string) => Promise<void>;
  updateFavorite: (id: string, name: string, address: string) => Promise<void>;
}

const STORAGE_KEY = "@monaide_favorites";

const FavoritesContext = createContext<FavoritesContextType | null>(null);

export function FavoritesProvider({ children }: { children: React.ReactNode }) {
  const [favorites, setFavorites] = useState<FavoritePlace[]>([]);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((raw) => {
      if (raw) {
        try {
          setFavorites(JSON.parse(raw));
        } catch {
          setFavorites([]);
        }
      }
    });
  }, []);

  const save = useCallback(async (list: FavoritePlace[]) => {
    setFavorites(list);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  }, []);

  const addFavorite = useCallback(
    async (name: string, address: string) => {
      const id =
        Date.now().toString() + Math.random().toString(36).substring(2, 9);
      const updated = [...favorites, { id, name, address }];
      await save(updated);
    },
    [favorites, save]
  );

  const removeFavorite = useCallback(
    async (id: string) => {
      const updated = favorites.filter((f) => f.id !== id);
      await save(updated);
    },
    [favorites, save]
  );

  const updateFavorite = useCallback(
    async (id: string, name: string, address: string) => {
      const updated = favorites.map((f) =>
        f.id === id ? { ...f, name, address } : f
      );
      await save(updated);
    },
    [favorites, save]
  );

  return (
    <FavoritesContext.Provider
      value={{ favorites, addFavorite, removeFavorite, updateFavorite }}
    >
      {children}
    </FavoritesContext.Provider>
  );
}

export function useFavorites(): FavoritesContextType {
  const ctx = useContext(FavoritesContext);
  if (!ctx)
    throw new Error("useFavorites must be used within FavoritesProvider");
  return ctx;
}
