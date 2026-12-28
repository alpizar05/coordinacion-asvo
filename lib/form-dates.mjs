/** ISO calendar dates supported by the forms and PostgreSQL (there is no year zero).
 * @param {string} value
 * @returns {boolean}
 */
export function validFormDate(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && !value.startsWith('0000-') && new Date(value).toJSON()?.slice(0, 10) === value;
}
/** Explicit ISO date/time with zone; no implicit timezone or reception timestamp. */
export function validFormTimestamp(value) {
 const match=/^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d+)?(Z|[+-](\d{2}):(\d{2}))$/.exec(value);
 return !!match&&validFormDate(match[1])&&Number(match[2])<24&&Number(match[3])<60&&Number(match[4])<60&&(!match[6]||(Number(match[6])<=14&&Number(match[7])<60&&(Number(match[6])!==14||Number(match[7])===0)));
}
