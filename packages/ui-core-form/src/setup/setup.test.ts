// @vitest-environment jsdom

import i18next from 'i18next';
import type {
  StringSchema,
  ValidationError,
} from 'yup';
import {
  array,
  mixed,
  number,
  string,
} from 'yup';
import { ValidationUtil } from '@gen-epix/ui-core/utils/ValidationUtil';

import { setupUiCoreForm } from './setup';

type CustomValidationName = 'alpha' | 'alphaNumeric' | 'decimal0' | 'decimal1' | 'decimal2' | 'decimal3' | 'decimal4' | 'decimal5' | 'decimal6' | 'email' | 'extendedAlphaNumeric' | 'freeFormText' | 'latLong' | 'regex' | 'strictAlpha' | 'strictAlphaNumeric' | 'timeMonth' | 'timeQuarter' | 'timeWeek' | 'timeYear' | 'url' | 'uuid4';

const getErrorMessage = (schema: { validateSync: (value: unknown, options?: { strict?: boolean }) => unknown }, value: unknown): string | undefined => {
  try {
    // Strict mode skips yup transforms (trim, lowercase, uppercase) so the raw value is asserted
    schema.validateSync(value, { strict: true });
    return undefined;
  } catch (error) {
    return (error as ValidationError).message;
  }
};

describe('setupUiCoreForm', () => {
  beforeAll(async () => {
    await i18next.init({
      lng: 'en',
      resources: {},
    });
    setupUiCoreForm();
  });

  describe('yup locale messages', () => {
    it.each([
      ['string min', () => string().min(3), 'ab', 'Should contain at least 3 characters'],
      ['string max', () => string().max(2), 'abc', 'Should contain at most 2 characters'],
      ['string length', () => string().length(2), 'abc', 'Should be precisely 2 characters long'],
      ['string lowercase', () => string().lowercase(), 'ABC', 'Should only contain lowercase characters'],
      ['string uppercase', () => string().uppercase(), 'abc', 'Should only contain uppercase characters'],
      ['string trim', () => string().trim(), ' abc ', 'Should not contain leading or trailing spaces'],
      ['number min', () => number().min(5), 1, 'Should be greater or equal to 5'],
      ['number max', () => number().max(5), 10, 'Should be lower or equal to 5'],
      ['number moreThan', () => number().moreThan(5), 5, 'Should be higher than 5'],
      ['number lessThan', () => number().lessThan(5), 5, 'Should be less than 5'],
      ['number integer', () => number().integer(), 1.5, 'Should be an integer'],
      ['number positive', () => number().positive(), -1, 'Should be a positive digit'],
      ['number negative', () => number().negative(), 1, 'Should be negative digit'],
      ['array min', () => array().min(2), [1], 'Should contain at least 2 option(s)'],
      ['array max', () => array().max(1), [1, 2], 'Should contain at most 1 option(s)'],
      ['mixed required', () => mixed().required(), undefined, 'Field is mandatory'],
    ])('applies the custom %s message', (_name, createSchema, invalidValue, expectedMessage) => {
      expect(getErrorMessage(createSchema(), invalidValue)).toBe(expectedMessage);
    });
  });

  describe('custom string validations', () => {
    it.each<[CustomValidationName, Parameters<typeof ValidationUtil.validate>[0], string, string, string]>([
      ['strictAlpha', 'STRICT_ALPHA', 'abc', '1a', 'Only letters (without diacritics) are allowed.'],
      ['strictAlphaNumeric', 'STRICT_ALPHA_NUMERIC', 'abc123', 'ab-c', 'Only digits and letters (without diacritics) are allowed.'],
      ['alpha', 'ALPHA', 'Émile', 'ab1', 'Only letters (including diacritics) are allowed.'],
      ['alphaNumeric', 'ALPHA_NUMERIC', 'Émile1', 'a-b', 'Only digits and letters (including diacritics) are allowed.'],
      ['extendedAlphaNumeric', 'EXTENDED_ALPHA_NUMERIC', 'Hello, world.', '\u0007', 'Only digits, letters (including diacritics) and punctuation marks are allowed.'],
      ['freeFormText', 'FREE_FORM_TEXT', 'Some text', '\u0007', 'Only freeform text characters are allowed.'],
      ['email', 'EMAIL', 'a@b.co', 'not-an-email', 'Only a valid email address is allowed.'],
      ['url', 'URL', 'https://example.com', 'not a url', 'Only a valid url is allowed.'],
      ['regex', 'REGEX', 'a+', 'a(', 'Only a valid regex is allowed.'],
      ['uuid4', 'UUID4', '123e4567-e89b-42d3-a456-426614174000', 'abc', 'Only a valid UUID is allowed.'],
      ['latLong', 'LAT_LONG', '13.7368, 100.5627', 'abc', 'Only valid latitude and longitude coordinates are allowed. For example: 13.7368, 100.5627'],
      ['timeWeek', 'TIME_WEEK', '2021-W01', 'abc', 'Only a valid time week is allowed. For example: 2021-W01'],
      ['timeQuarter', 'TIME_QUARTER', '2021-Q1', 'abc', 'Only a valid time quarter notation is allowed. For example: 2021-Q1'],
      ['timeMonth', 'TIME_MONTH', '2021-01', 'abc', 'Only a valid time month notation is allowed. For example: 2021-01'],
      ['timeYear', 'TIME_YEAR', '2021', 'abc', 'Only a valid time year notation is allowed. For example: 2021'],
      ['decimal0', 'DECIMAL_0', '-12', '1.5', 'Only a valid number is allowed. (signed, 0 decimal places)'],
      ['decimal1', 'DECIMAL_1', '1.5', '1.55', 'Only a valid number is allowed. (signed, maximum 1 decimal place, use \'.\' as decimal separator)'],
      ['decimal2', 'DECIMAL_2', '1.55', '1.555', 'Only a valid number is allowed. (signed, maximum 2 decimal place, use \'.\' as decimal separator)'],
      ['decimal3', 'DECIMAL_3', '1.555', '1.5555', 'Only a valid number is allowed. (signed, maximum 3 decimal place, use \'.\' as decimal separator)'],
      ['decimal4', 'DECIMAL_4', '1.5555', '1.55555', 'Only a valid number is allowed. (signed, maximum 4 decimal place, use \'.\' as decimal separator)'],
      ['decimal5', 'DECIMAL_5', '1.55555', '1.555555', 'Only a valid number is allowed. (signed, maximum 5 decimal place, use \'.\' as decimal separator)'],
      ['decimal6', 'DECIMAL_6', '1.555555', '1.5555555', 'Only a valid number is allowed. (signed, maximum 6 decimal place, use \'.\' as decimal separator)'],
    ])('registers %s as a yup string method backed by ValidationUtil %s', (methodName, patternKey, validValue, invalidValue, expectedMessage) => {
      const createSchema = (): StringSchema => string()[methodName]();

      expect(ValidationUtil.validate(patternKey, validValue)).toBe(true);
      expect(ValidationUtil.validate(patternKey, invalidValue)).toBe(false);
      expect(createSchema().isValidSync(validValue)).toBe(true);
      expect(createSchema().isValidSync(invalidValue)).toBe(false);
      expect(getErrorMessage(createSchema(), invalidValue)).toBe(expectedMessage);
    });
  });
});
