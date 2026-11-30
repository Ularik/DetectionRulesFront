import { useCallback, useSyncExternalStore } from "react";

// Логический флаг-настройка одного пользователя (например, «панель папок свёрнута») в localStorage этого браузера.
// useSyncExternalStore: на сервере и при гидрации — false, затем сохранённое значение

const listeners = new Set<() => void>();
// Без localStorage (приватный режим) значение живёт до перезагрузки страницы
const fallback = new Map<string, boolean>();

function read(key: string) {
  if (fallback.has(key)) return fallback.get(key)!;
  try {
    return window.localStorage.getItem(key) === "1";
  } catch {
    return false;
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Изменение в другой вкладке
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

const getServerSnapshot = () => false;

export function useStoredFlag(key: string) {
  const getSnapshot = useCallback(() => read(key), [key]);
  const value = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const setValue = useCallback(
    (next: boolean) => {
      try {
        window.localStorage.setItem(key, next ? "1" : "0");
        fallback.delete(key);
      } catch {
        fallback.set(key, next);
      }
      listeners.forEach((listener) => listener());
    },
    [key],
  );

  return [value, setValue] as const;
}
