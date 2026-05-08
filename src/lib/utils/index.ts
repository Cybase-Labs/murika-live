import { IJobSkill } from "@/components/ui/job-card";

/**
 *
 * @param str
 * @returns for example: "FIRST_TERM" => "First Term"
 */
const mapSpecialEnumLabel = (value: string | null | undefined) => {
  if (!value) return "";
  if (value.toUpperCase() === "VOLUNTEER_UNPAID") return "Internship";
  return value;
};

export const enumToCamelCase = (
  str: string | null | undefined,
  isCapitalized: boolean = false
) => {
  if (!str) return "";
  if (typeof str === "object") {
    return (str as any)
      ?.map((msg: string) =>
        mapSpecialEnumLabel(msg)
          ?.split(/[\s_]+/)
          .map((word) => {
            return isCapitalized
              ? word?.toUpperCase()
              : word?.charAt(0).toUpperCase() + word?.slice(1)?.toLowerCase();
          })
          .join(" ")
      )
      .join(", ");
  } else {
    return mapSpecialEnumLabel(str)
      ?.split(/[\s_]+/)
      .map((word) => {
        return isCapitalized
          ? word?.toUpperCase()
          : word?.charAt(0).toUpperCase() + word?.slice(1)?.toLowerCase();
      })
      .join(" ");
  }
};

const dateFormatter = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

const MS_PER_WEEK = 7 * 24 * 60 * 60 * 1000;

/**
 * Parse API date values safely.
 * Supports ISO strings, unix timestamps in seconds/milliseconds, and Date objects.
 * Returns null for empty/invalid/epoch-zero values.
 */
export const parseApiDate = (
  value?: string | number | Date | null
): Date | null => {
  if (value === null || value === undefined) return null;

  if (value instanceof Date) {
    const time = value.getTime();
    return Number.isNaN(time) || time <= 0 ? null : value;
  }

  if (typeof value === "number") {
    if (!Number.isFinite(value) || value <= 0) return null;
    const ms = value < 1_000_000_000_000 ? value * 1000 : value;
    const parsed = new Date(ms);
    return Number.isNaN(parsed.getTime()) || parsed.getTime() <= 0 ? null : parsed;
  }

  const trimmed = value.trim();
  if (!trimmed) return null;

  if (trimmed === "0" || trimmed.toLowerCase() === "null" || trimmed.toLowerCase() === "undefined") {
    return null;
  }

  if (/^\d+$/.test(trimmed)) {
    const asNumber = Number(trimmed);
    if (!Number.isFinite(asNumber) || asNumber <= 0) return null;
    const ms = asNumber < 1_000_000_000_000 ? asNumber * 1000 : asNumber;
    const parsed = new Date(ms);
    return Number.isNaN(parsed.getTime()) || parsed.getTime() <= 0 ? null : parsed;
  }

  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) || parsed.getTime() <= 0 ? null : parsed;
};

/**
 * Calculates start and end dates based on a start date string and duration in weeks.
 * Returns formatted dates like "12 Jan 2026".
 * Optimized for performance by reusing the formatter.
 *
 * @param startDateStr - Start date in string format (e.g., "2025-02-01") or Date object
 * @param durationWeeks - Duration in weeks
 * @returns Object with formatted startDate and endDate, or empty strings if invalid
 */
export const calculateJobDurationDates = (
  startDateStr: string | Date,
  durationWeeks: number
) => {
  // Fast path: if inputs are missing/invalid types
  if (!startDateStr || typeof durationWeeks !== "number")
    return { startDate: "", endDate: "" };

  const startDate = new Date(startDateStr);

  // Check for invalid date
  if (isNaN(startDate.getTime())) return { startDate: "", endDate: "" };

  // Calculate end date using pre-calculated constant
  const endDate = new Date(startDate.getTime() + durationWeeks * MS_PER_WEEK);

  return {
    startDate: dateFormatter.format(startDate),
    endDate: dateFormatter.format(endDate),
  };
};

/**
 *
 * @param skills
 * @returns
 */
export const getSkills = (skills: IJobSkill[]) => {
  return skills?.map((skill) => {
    return skill?.skill_name;
  });
};
/**
 * Calculates the time difference between the current time and a given date string.
 * Returns a string indicating the time difference in hours or days.
 *
 * @param dateString - The date string to compare with the current time
 * @returns A string indicating the time difference in hours or days
 */
export const timeAgo = (dateString: string): string => {
  const now = new Date();
  const past = new Date(dateString);

  const diffMs = now.getTime() - past.getTime();
  const diffMinutes = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffHours / 24);
  const diffWeeks = Math.floor(diffDays / 7);
  const diffMonths = Math.floor(diffDays / 30);

  // Less than 1 minute
  if (diffMinutes < 1) {
    return "just now";
  }

  // Less than 1 hour (1-59 minutes)
  if (diffMinutes < 60) {
    return `${diffMinutes} minute${diffMinutes !== 1 ? "s" : ""} ago`;
  }

  // Less than 1 day (1-23 hours)
  if (diffHours < 24) {
    return `${diffHours} hour${diffHours !== 1 ? "s" : ""} ago`;
  }

  // Less than 14 days (1-13 days)
  if (diffDays < 14) {
    return `${diffDays} day${diffDays !== 1 ? "s" : ""} ago`;
  }

  // Less than 5 weeks (14-34 days)
  if (diffWeeks < 5) {
    return `${diffWeeks} week${diffWeeks !== 1 ? "s" : ""} ago`;
  }

  // 5 weeks or more
  return `${diffMonths} month${diffMonths !== 1 ? "s" : ""} ago`;
};

/**
 * Format large numbers in a compact way (e.g., 5000000 -> "5M", 1500000 -> "1.5M")
 */
export const formatCompactNumber = (num: number, currency: any): string => {
  if (!num || num === 0) return "0";
  // if (num >= 1000000) {
  //   const millions = num / 1000000;
  //   return millions % 1 === 0 ? `${millions}M` : `${millions.toFixed(1)}M`;
  // } else if (num >= 1000) {
  //   const thousands = num / 1000;
  //   return thousands % 1 === 0 ? `${thousands}K` : `${thousands.toFixed(1)}K`;
  // }
  return new Intl.NumberFormat("en-us",{
    style:"currency",
    currency

  }).format(num);
};

/**
 * Format budget range in a compact way
 */
export const formatBudgetRange = (
  currency: string,
  min: number,
  max?: number
): string => {
  const minFormatted = formatCompactNumber(min, currency);
  if (max && max !== min) {
    const maxFormatted = formatCompactNumber(max, currency);
    return `${minFormatted} - ${maxFormatted}`;
  }
  return `${minFormatted}`;
};
/**
 * Format currenncy in a compact way
 */
export const formatCurrency = (currency: string, amount: number): string => {
  const formattedAmount = formatCompactNumber(amount, currency);
  return `${currency} ${formattedAmount}`;
};
 

/**
 * Format date in a readable way
 * @param dateString - The date string to format
 * @returns A formatted date string
 */
export const formatDate = (dateString?: string) => {
  if (!dateString) return "N/A";
  const date = parseApiDate(dateString);
  if (!date) return "N/A";

  return date.toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};
