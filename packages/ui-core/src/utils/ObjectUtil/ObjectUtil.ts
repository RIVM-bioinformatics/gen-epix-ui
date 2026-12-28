import isEqual from 'lodash/isEqual';

export class ObjectUtil {
  public static deepNullifyEmptyStrings(inputObject: string): null | string;
  public static deepNullifyEmptyStrings<T>(inputObject: T): T;
  public static deepNullifyEmptyStrings<T>(inputObject: T): null | T {
    const clonedObject = structuredClone(inputObject);
    if (typeof clonedObject === 'string') {
      return clonedObject === '' ? null : clonedObject;
    }
    ObjectUtil.nullifyEmptyStrings(clonedObject);
    return clonedObject;
  }

  public static getObjectDiff(obj1: Record<string, unknown>, obj2: Record<string, unknown>) {
    const diff = Object.keys(obj2).reduce((result, key) => {
      if (!Object.hasOwn(obj1, key)) {
        result.push(key);
      } else if (isEqual(obj1[key], obj2[key])) {
        result.splice(result.indexOf(key), 1);
      }
      return result;
    }, Object.keys(obj1));
    return diff;
  }

  public static mergeWithUndefined<T extends { [key: string]: unknown }>(obj1: T, obj2: T): T {
    const final = {
      ...obj1,
      ...obj2,
    };
    Object.keys(obj2).forEach((key) => {
      if (obj2[key] === undefined || obj2[key] === null) {
        delete final[key];
      }
    });
    return final;
  }

  private static nullifyEmptyStrings(value: unknown, seenObjects = new WeakSet<object>()): unknown {
    if (typeof value === 'string') {
      return value === '' ? null : value;
    }
    if (value === null || typeof value !== 'object') {
      return value;
    }

    if (seenObjects.has(value)) {
      return value;
    }
    seenObjects.add(value);

    if (Array.isArray(value)) {
      const array = value as unknown[];
      array.forEach((item, index) => {
        array[index] = ObjectUtil.nullifyEmptyStrings(item, seenObjects);
      });
      return array;
    }

    const prototype = Reflect.getPrototypeOf(value);
    if (prototype !== Object.prototype && prototype !== null) {
      return value;
    }

    const objectValue = value as Record<string, unknown>;
    Object.entries(objectValue).forEach(([key, nestedValue]) => {
      objectValue[key] = ObjectUtil.nullifyEmptyStrings(nestedValue, seenObjects);
    });
    return value;
  }
}
