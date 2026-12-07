import {
  describe,
  expect,
  it,
} from 'vitest';

import { getAdminPageItemName } from './adminPageName';

describe('getAdminPageItemName', () => {
  it.each([
    { expected: '  Source name  ', item: { name: '  Source name  ' }, trim: true },
    { expected: 'Source name', item: { name: 'Source name' }, trim: false },
    { expected: '12', item: { name: 12 }, trim: true },
  ])('returns the display value for $expected', ({ expected, item, trim }) => {
    expect(getAdminPageItemName(item, [
      { allowNumber: true, field: 'name', kind: 'value', trim },
    ], () => 'New item')).toBe(expected);
  });

  it('continues past blank values and returns the first valid later value', () => {
    expect(getAdminPageItemName({ first: '  ', second: 'Later value' }, [
      { field: 'first', kind: 'value', trim: true },
      { field: 'second', kind: 'value', trim: true },
    ], () => 'New item')).toBe('Later value');
  });

  it.each([
    { name: '', reason: 'empty' },
    { name: 12, reason: 'non-string' },
  ])('skips $reason option values', ({ name }) => {
    expect(getAdminPageItemName({ name }, [
      { field: 'name', kind: 'option', options: [] },
    ], () => 'New item')).toBe('New item');
  });

  it('returns a matching option label before subsequent candidates', () => {
    expect(getAdminPageItemName({ conceptId: 'concept-1', source: 'Source value' }, [
      { field: 'conceptId', kind: 'option', options: [{ label: 'Concept label', value: 'concept-1' }] },
      { field: 'source', kind: 'value', trim: true },
    ], () => 'New item')).toBe('Concept label');
  });

  it('uses the raw option value when its matching option has no label', () => {
    expect(getAdminPageItemName({ conceptId: 'concept-1' }, [
      { field: 'conceptId', kind: 'option', options: [{ value: 'concept-1' }] },
    ], () => 'New item')).toBe('concept-1');
  });

  it('keeps the first unmatched option value until a later label or fallback is reached', () => {
    expect(getAdminPageItemName({ firstId: 'first-id', secondId: 'second-id' }, [
      { field: 'firstId', kind: 'option', options: [] },
      { field: 'secondId', kind: 'option', options: [{ label: 'Second label', value: 'second-id' }] },
    ], () => 'New item')).toBe('Second label');

    expect(getAdminPageItemName({ firstId: 'first-id', secondId: 'second-id' }, [
      { field: 'firstId', kind: 'option', options: [] },
      { field: 'secondId', kind: 'option', options: [] },
    ], () => 'New item')).toBe('first-id');
  });

  it('prefers a row id to the unmatched option value', () => {
    expect(getAdminPageItemName({ conceptId: 'concept-id', id: 'row-id' }, [
      { field: 'conceptId', kind: 'option', options: [] },
    ], () => 'New item')).toBe('row-id');
  });

  it('uses the new-item name when no candidate or row id can name the item', () => {
    expect(getAdminPageItemName({ name: '' }, [
      { field: 'name', kind: 'value', trim: true },
    ], () => 'New item')).toBe('New item');

    expect(getAdminPageItemName({ id: 12 }, [], () => 'New item')).toBe('New item');
    expect(getAdminPageItemName({ id: '' }, [], () => 'New item')).toBe('New item');
    expect(getAdminPageItemName({ name: 12 }, [
      { field: 'name', kind: 'value' },
    ], () => 'New item')).toBe('New item');
  });
});
