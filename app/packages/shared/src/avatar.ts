// Save format: one base-36 digit per appearance field. The 11-digit format
// predates the headwear and beard-colour fields, which append two digits.
export const LEGACY_AVATAR_FIELDS = 11;
export const AVATAR_FIELDS = 13;
const avatarCode = new RegExp(`^custom-(?:[0-9a-z]{${LEGACY_AVATAR_FIELDS}}|[0-9a-z]{${AVATAR_FIELDS}})$`);

export function isCustomAvatar(value: unknown): value is string {
  return typeof value === "string" && avatarCode.test(value);
}
