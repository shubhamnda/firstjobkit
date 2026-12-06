/**
 * Sponsors keep FirstJobKit free. Add a paid sponsor here and it appears in the sponsor panel at the
 * top of the home page, labelled "Sponsored by". Empty slots show "Your brand here".
 * Rules (shown on /sponsor/): no fee-charging job schemes, no tracking scripts, no fake jobs.
 */
export interface Sponsor {
  name: string;
  /** one short line, under 45 characters */
  line: string;
  url: string;
  /** one or two letters for the badge, used when there is no logo */
  initials: string;
  /** badge colour */
  colour: string;
  /** optional logo in /public (e.g. "/sponsors/acme.png"), square */
  logo?: string;
  /** the full-width top spot ("Powered by …"); one sponsor at most */
  featured?: boolean;
  /** a small pill after the name, e.g. "Open source" or "+$5 free" */
  badge?: string;
}

export const SPONSORS: Sponsor[] = [];

/** Grid slots under the featured spot (filled first, then open slots). Even, for two columns. */
export const SPONSOR_SLOTS = 6;
