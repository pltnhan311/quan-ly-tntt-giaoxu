import { useCallback, useEffect, useState } from 'react';

// The chi đoàn picked on Đoàn viên, Điểm danh, Điểm số and Báo cáo, shared while the tab is open.
// sessionStorage is used on purpose: closing the tab or reopening the app forgets it, so nobody
// starts the next Sunday on yesterday's class by mistake.
const STORAGE_KEY = 'tntt:selected-class';
const ALL = 'all';

function readStored(): string {
  try {
    return sessionStorage.getItem(STORAGE_KEY) ?? '';
  } catch {
    return '';
  }
}

function store(value: string) {
  try {
    if (value) sessionStorage.setItem(STORAGE_KEY, value);
    else sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Private mode or storage disabled: the choice just is not remembered.
  }
}

interface Options {
  // Value from the page URL (Đoàn viên keeps ?classId=). It wins over the remembered class.
  initial?: string;
  // Whether "all" is a valid choice on this page (Đoàn viên for admin / Trưởng Ngành).
  allowAll?: boolean;
  // Used when nothing else applies, e.g. "all" so the list is not empty on arrival.
  fallback?: string;
}

/**
 * Selected class shared between pages.
 * - Someone with exactly one class gets it selected automatically.
 * - Otherwise the class chosen on another page in this tab is reused when it is still in the list.
 */
export function useSelectedClass(classes: { id: string }[] | undefined, options: Options = {}) {
  const { initial = '', allowAll = false, fallback = '' } = options;
  const [selected, setSelectedState] = useState<string>(initial);

  useEffect(() => {
    if (!classes) return;
    const isValid = (id: string) => !!id && (classes.some(cls => cls.id === id) || (allowAll && id === ALL));
    setSelectedState(current => {
      if (isValid(current)) return current;
      if (classes.length === 1) return classes[0].id;
      const remembered = readStored();
      if (isValid(remembered)) return remembered;
      return isValid(fallback) ? fallback : '';
    });
  }, [classes, allowAll, fallback]);

  const setSelected = useCallback((id: string) => {
    setSelectedState(id);
    // "all" is page-specific; only a real class is carried to the other pages.
    if (id !== ALL) store(id);
  }, []);

  return [selected, setSelected] as const;
}