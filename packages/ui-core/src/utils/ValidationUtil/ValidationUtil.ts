const LAT_LONG_COORDINATE = /^[-+]?(?:0|[1-9]\d*)(?:\.\d+)?$/;

const isCoordinateWithinRange = (coordinate: string, maximum: number): boolean => {
  if (!LAT_LONG_COORDINATE.test(coordinate)) {
    return false;
  }

  const unsignedCoordinate = coordinate.replace(/^[-+]/, '');
  const [integerPart, fractionalPart] = unsignedCoordinate.split('.');
  if (Number(unsignedCoordinate) > maximum) {
    return false;
  }
  return Number(integerPart) !== maximum || fractionalPart === undefined || !/[1-9]/.test(fractionalPart);
};

const isValidLatLong = (value: string): boolean => {
  const separatorIndex = value.indexOf(',');
  if (separatorIndex < 0 || value.includes(',', separatorIndex + 1)) {
    return false;
  }

  const latitude = value.slice(0, separatorIndex);
  const longitude = value.slice(separatorIndex + 1).replace(/^\s*/, '');
  return isCoordinateWithinRange(latitude, 90) && isCoordinateWithinRange(longitude, 180);
};

const URL_SCHEME = /^https?:\/\//;
const URL_DOMAIN_CHARACTER = /^[\w-]$/;
const URL_SUFFIX_CHARACTER = /^[\w.,@?^=%&:/~+#-]$/;
const URL_SUFFIX_END_CHARACTER = /^[\w@?^=%&/~+#-]$/;

const isValidUrl = (value: string): boolean => {
  const url = value.replace(URL_SCHEME, '');
  const suffixMatches = new Array<boolean>(url.length + 1).fill(false);
  suffixMatches[url.length] = true;

  for (let position = url.length - 1; position >= 0; position--) {
    const character = url[position];
    suffixMatches[position] = suffixMatches[position + 1]
      && URL_SUFFIX_CHARACTER.test(character)
      && (position < url.length - 1 || URL_SUFFIX_END_CHARACTER.test(character));
  }

  let domainSeparatorCount = 0;
  let currentLabelHasCharacters = false;
  for (let position = 0; position <= url.length; position++) {
    if (currentLabelHasCharacters && domainSeparatorCount > 0 && suffixMatches[position]) {
      return true;
    }
    if (position === url.length) {
      break;
    }

    const character = url[position];
    if (URL_DOMAIN_CHARACTER.test(character)) {
      currentLabelHasCharacters = true;
      continue;
    }
    if (character === '.' && currentLabelHasCharacters) {
      domainSeparatorCount++;
      currentLabelHasCharacters = false;
      continue;
    }
    return false;
  }
  return false;
};

const VALIDATOR = {
  ALPHA: /^[A-Za-z ŠŒŽšœžŸÀ-ÖØ-öø-ÿ]*$/,
  ALPHA_NUMERIC: /^[\dA-Za-z ŠŒŽšœžŸÀ-ÖØ-öø-ÿ]*$/,
  DECIMAL_0: /^[-+]?\d+$/,
  DECIMAL_1: /^[-+]?(?:\d+(?:\.\d)?|\.\d)$/,
  DECIMAL_2: /^[-+]?(?:\d+(?:\.\d{1,2})?|\.\d{1,2})$/,
  DECIMAL_3: /^[-+]?(?:\d+(?:\.\d{1,3})?|\.\d{1,3})$/,
  DECIMAL_4: /^[-+]?(?:\d+(?:\.\d{1,4})?|\.\d{1,4})$/,
  DECIMAL_5: /^[-+]?(?:\d+(?:\.\d{1,5})?|\.\d{1,5})$/,
  DECIMAL_6: /^[-+]?(?:\d+(?:\.\d{1,6})?|\.\d{1,6})$/,
  EMAIL: /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
  EXTENDED_ALPHA_NUMERIC: /^[\dA-Za-z ŠŒŽšœžŸÀ-ÖØ-öø-ÿ&'(),./:;_<>[\]-]*$/,
  FREE_FORM_TEXT: /^[\s\u0021-\u009F\u00A1-\u00FF]*$/,
  LAT_LONG: isValidLatLong,
  // eslint-disable-next-line @typescript-eslint/naming-convention
  REGEX: (value: string) => {
    try {
      // Try to create a new RegExp object with the provided value
      new RegExp(value);
      return true; // If successful, the regex is valid
    } catch (error: unknown) {
      if (error instanceof SyntaxError) {
        return false;
      }
      throw error;
    }
  },
  STRICT_ALPHA: /^[A-Za-z]*$/,
  STRICT_ALPHA_NUMERIC: /^[\dA-Za-z]*$/,
  TIME_MONTH: /^\d{4}-(1[0-2]|0[1-9])$/,
  TIME_QUARTER: /^\d{4}-[qQ][1-4]$/,
  TIME_WEEK: /^\d{4}-[wW]([1-9]|(0[1-9]|[1-4]\d)|(5[0-3]))$/,
  TIME_YEAR: /^\d{4}$/,
  URL: isValidUrl,
  UUID4: /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
};

const EMPTY_STRING = /^\s+$/;

export class ValidationUtil {
  public static validate(patternKey: keyof typeof VALIDATOR, value: null | number | string | undefined, isRequired = false): boolean {
    if (value === undefined || value === null || value === '') {
      return !isRequired;
    }
    if (typeof value === 'number') {
      value = value.toString();
    }
    // Check for empty string (only spaces, tabs, new lines)
    if (EMPTY_STRING.test(value)) {
      return false;
    }
    if (typeof VALIDATOR[patternKey] === 'function') {
      return VALIDATOR[patternKey](value);
    }
    return VALIDATOR[patternKey].test(value);
  }
}
