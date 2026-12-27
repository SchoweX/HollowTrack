import type { Struktur } from './types';
import { clone, sorted } from './utils';

type SetStructure = (updater: (current: Struktur) => Struktur) => void;

export function createCategoryActions(setStructure: SetStructure) {
  const moveCategory = (
    id: string,
    direction: -1 | 1,
    visibleIds?: string[]
  ) => {
    setStructure((current) => {
      const next = clone(current);
      const ordered = sorted(next.kategorien);

      const visible = visibleIds
        ? visibleIds.filter(key => ordered.some(c => c.id === key))
        : ordered.filter(c => !c.archive).map(c => c.id);

      const index = visible.indexOf(id);
      const target = index + direction;

      if(index < 0 || target < 0 || target >= visible.length)
        return current;

      const first = ordered.findIndex(c => c.id === id);
      const second = ordered.findIndex(c => c.id === visible[target]);

      if(first < 0 || second < 0)return current;

      [ordered[first],ordered[second]] =
        [ordered[second],ordered[first]];

      ordered.forEach((category,index) => {
        category.position = index + 1;
      });

      next.kategorien = ordered;
      return next;
    });
  };

  return { moveCategory };
}
