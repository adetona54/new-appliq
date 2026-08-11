// Small display formatters shared across screens so labels/dates read the same
// everywhere.

/** SCHOLARSHIP → "Scholarship", RESEARCH_COMPETITION → "Research Competition". */
export function formatType(type: string): string {
  return type
    .toLowerCase()
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

/**
 * First name for greetings, falling back to the email's local part and then to
 * a neutral word. `User.name` is nullable because the Auth.js adapter can
 * create an account from an OAuth profile that carries no name — every greeting
 * goes through here so that case never renders "undefined's applications".
 */
export function displayName(user: {
  name?: string | null;
  email?: string | null;
}): string {
  const name = user.name?.trim();
  if (name) return name.split(" ")[0];

  const local = user.email?.split("@")[0]?.trim();
  if (local) return local;

  return "there";
}

export function formatDate(date: Date | string | null | undefined): string {
  if (!date) return "";
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
