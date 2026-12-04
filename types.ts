export interface Experience {
  role: string;
  /** Compact role label for scannable list rows. */
  shortRole?: string;
  company: string;
  /** Compact company name for list rows. */
  shortCompany?: string;
  location: string;
  /** First year in the role (calendar year only). */
  startYear: number;
  /** Employment duration (e.g. "1 year"), not a date range. */
  period: string;
  /** Compact duration label (e.g. "4m", "5y"). */
  shortPeriod?: string;
  /** One-line impact summary shown before expanding full bullets. */
  summary?: string;
  description: string;
  responsibilities: string[];
}

export interface Project {
  name: string;
  /** Short inline tagline rendered beside the project title. */
  tagline?: string;
  description: string;
  stats?: string;
  link?: string;
  /** True when link is an internal SPA route rather than an external URL. */
  internal?: boolean;
  /** Date or range for independent work / dated artifacts. */
  period?: string;
  /** Portfolio grouping for sectioned display. */
  group?: 'award' | 'community' | 'independent';
}

export interface Skill {
  category: string;
  /** Short label for minimal two-column lists. */
  shortCategory?: string;
  items: string[];
}
