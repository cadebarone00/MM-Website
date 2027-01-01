/** tz-lookup (no types of its own): a point on the map → its IANA time zone name. Works offline. Throws on a bad point. */
declare module "tz-lookup" {
  export default function tzlookup(latitude: number, longitude: number): string;
}
