/**
 * @description A single field-level failure, as returned in an API error response.
 *
 * Kept deliberately flat: `field` is a dot path (`"user.email"`) so a client can map an
 * error back onto a form input without walking a nested structure.
 */
export type ErrorType = {
  /** Dot-separated path to the offending field, e.g. `"address.postcode"`. */
  field: string;
  /** Human-readable description of what was wrong with that field. */
  message: string;
};
