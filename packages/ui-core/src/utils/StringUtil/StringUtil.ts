import { v4 } from 'uuid';

export class StringUtil {
  public static advancedSortComperator(a: null | string | undefined, b: null | string | undefined): number {
    if (a === b) {
      return 0;
    }
    if (!a) {
      return 1;
    }
    if (!b) {
      return -1;
    }

    const regex = /\d+|\D+/g;
    const aParts = a.match(regex) ?? [];
    const bParts = b.match(regex) ?? [];

    for (let i = 0; i < Math.min(aParts.length, bParts.length); i++) {
      const aValue = aParts[i];
      const bValue = bParts[i];

      if (aValue === bValue) {
        continue;
      }
      const isAFinite = Number.isFinite(+aValue);
      const isBFinite = Number.isFinite(+bValue);
      if (isAFinite && isBFinite) {
        return +aValue - +bValue;
      }
      if (isAFinite) {
        return -1;
      }
      if (isBFinite) {
        return 1;
      }
      return aValue.localeCompare(bValue);
    }
    return Math.sign(aParts.length - bParts.length);

  }

  public static clean(value: null | string | undefined): null | string | undefined {
    if (!value) {
      return value;
    }
    return value.replace(/[^\dA-zÀ-ú]/g, '');
  }

  public static createHash(str: string, seed = 0): string {
    let h1 = 0xdeadbeef ^ seed, h2 = 0x41c6ce57 ^ seed;
    for (let index = 0; index < str.length; index++) {
      const codePoint = str.codePointAt(index);
      if (codePoint === undefined) {
        continue;
      }
      const codeUnit = codePoint > 0xFFFF
        ? 0xD800 + ((codePoint - 0x10000) >> 10)
        : codePoint;
      h1 = Math.imul(h1 ^ codeUnit, 2654435761);
      h2 = Math.imul(h2 ^ codeUnit, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507);
    h1 ^= Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507);
    h2 ^= Math.imul(h1 ^ (h1 >>> 13), 3266489909);

    return String(4294967296 * (2097151 & h2) + (h1 >>> 0));
  }

  public static createSlug(input: string): string {
    return input
      .toString()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim()
      .replace(/\s+/g, '-')
      .replace(/[^\w-]+/g, '')
      .replace(/--+/g, '-');
  }

  public static createUuid(): string {
    return v4();
  }

  public static sortComperator(a: string, b: string): number {
    return a.localeCompare(b);
  }

  public static toString(value: null | number | string | undefined): string {
    if (typeof value === 'number') {
      return value.toString();
    }
    return value ?? '';
  }
}
