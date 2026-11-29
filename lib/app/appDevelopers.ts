/**
 * Developer accounts (project_specs.md "Building blocks for developer accounts"): logins whose email is in the Vercel
 * setting APP_DEVELOPER_EMAILS (comma-separated) see the app's Building blocks in TestFlight / store builds too.
 * Case and spaces are ignored; an empty or missing setting means no one.
 */
export function isAppDeveloper(email: string | null | undefined, list: string | undefined = process.env.APP_DEVELOPER_EMAILS): boolean {
  const mine = email?.trim().toLowerCase();
  if (!mine || !list) return false;
  return list.split(",").some((entry) => entry.trim().toLowerCase() === mine);
}
