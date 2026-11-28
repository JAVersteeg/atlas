import { describe, expect, it } from 'vitest';

import { categoryNames, groupByCategory } from '@/features/habits/habitCategories';

const habit = (name: string, position: number, category: string | null) => ({
  name,
  position,
  category,
});

describe('groupByCategory', () => {
  it('orders categories by their first habit and puts uncategorised habits last', () => {
    const groups = groupByCategory([
      habit('a', 3, null),
      habit('b', 2, 'Sport'),
      habit('c', 1, 'Slaap'),
      habit('d', 4, 'Sport'),
      habit('e', 5, '  '),
    ]);
    expect(groups.map((group) => group.category)).toEqual(['Slaap', 'Sport', null]);
    expect(groups[1].habits.map((item) => item.name)).toEqual(['b', 'd']);
    expect(groups[2].habits.map((item) => item.name)).toEqual(['a', 'e']);
  });

  it('has no group when there are no habits', () => {
    expect(groupByCategory([])).toEqual([]);
  });
});

describe('categoryNames', () => {
  it('lists the labels in use once, in display order', () => {
    expect(
      categoryNames([habit('a', 2, 'Sport'), habit('b', 1, 'Slaap'), habit('c', 3, 'Sport')]),
    ).toEqual(['Slaap', 'Sport']);
  });
});
