import { useCallback, useState } from "react";

export default function useAccordion(initial = []) {
  const [openIds, setOpenIds] = useState(
    () => new Set([].concat(initial ?? [])),
  );

  const toggle = useCallback((id) => {
    setOpenIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const isOpen = useCallback((id) => openIds.has(id), [openIds]);

  return { openIds, isOpen, toggle };
}