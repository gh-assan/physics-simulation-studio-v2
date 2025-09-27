/**
 * schemaHelpers
 * Utilities to reduce duplication in negative schema / parameter validation tests.
 *
 * generateSchemaTestCases: Expands an array of invalid (or boundary) values into structured test case objects
 * with consistent naming, message expectation pattern, and optional shared context.
 *
 * expectValidationError: Executes a function and asserts it throws with a message matching a provided RegExp.
 * Provides high-signal failure messages without abstracting test intent.
 */
export interface GeneratedSchemaTestCase<TValue, TContext = unknown> {
  name: string;
  value: TValue;
  run: () => void | Promise<void>;
  message: RegExp;
  context?: TContext;
}

export interface GenerateSchemaTestCasesParams<TValue, TContext = unknown> {
  field: string; // semantic field name, e.g. "mass"
  values: readonly TValue[]; // values to expand into cases
  message: RegExp; // expected error message pattern
  factory: (
    value: TValue,
    context: TContext | undefined,
  ) => () => void | Promise<void>; // produces executable
  name?: (value: TValue, field: string) => string; // optional name formatter
  context?: TContext; // optional shared context passed through
}

export function generateSchemaTestCases<TValue, TContext = unknown>(
  params: GenerateSchemaTestCasesParams<TValue, TContext>,
): GeneratedSchemaTestCase<TValue, TContext>[] {
  if (!params || !Array.isArray(params.values)) {
    throw new Error("generateSchemaTestCases requires a values array");
  }
  const { field, values, message, factory, name: makeName, context } = params;
  return values.map((v) => {
    const name = makeName ? makeName(v, field) : `${field}: ${String(v)}`;
    return {
      name,
      value: v,
      run: factory(v, context),
      message,
      context,
    };
  });
}

/**
 * Executes fn and asserts it throws an Error whose message matches pattern.
 * Throws rich diagnostic errors when expectations are not met.
 */
export function expectValidationError(fn: () => any, pattern: RegExp): void {
  let threw = false;
  try {
    fn();
  } catch (err: any) {
    threw = true;
    const msg = (err && err.message) || String(err);
    if (!pattern.test(msg)) {
      throw new Error(
        `Expected error message to match ${pattern}, received: ${msg}`,
      );
    }
  }
  if (!threw) {
    throw new Error(
      `Expected function to throw error matching ${pattern}, but it did not throw`,
    );
  }
}

/**
 * Combines generateSchemaTestCases + validation execution to reduce common duplication pattern.
 * Generates test cases for invalid values and validates they all throw expected errors.
 * Saves ~3-4 lines per validation test by eliminating the for-loop + expect boilerplate.
 */
export function expectSchemaErrors<TValue, TContext = unknown>(
  params: GenerateSchemaTestCasesParams<TValue, TContext>,
): void {
  const cases = generateSchemaTestCases(params);
  for (const c of cases) {
    expect(() => c.run()).toThrow(c.message);
  }
}
