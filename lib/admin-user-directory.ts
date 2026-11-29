import { serializeCsv, type CsvValue } from "./admin-csv.js";

export interface UserDirectoryRecord {
  name: string;
  email: string;
  role: string;
  status: string;
  verified: boolean;
}

export interface UserDirectoryFilters {
  query: string;
  status: string;
  role: string;
  verified: "All" | "Verified" | "Unverified";
}

export interface UserDirectoryExportRecord extends UserDirectoryRecord {
  profileCompletion: number;
  trust: number;
  joined: string;
  activity: string;
}

export interface PageSlice<T> {
  page: number;
  pages: number;
  start: number;
  end: number;
  total: number;
  items: T[];
}

/** Filters directory rows by the same search and facets presented in the admin UI. */
export function filterUserDirectory<T extends UserDirectoryRecord>(
  users: readonly T[],
  filters: UserDirectoryFilters,
): T[] {
  const search = filters.query.trim().toLowerCase();

  return users.filter(
    (user) =>
      (!search || user.name.toLowerCase().includes(search) || user.email.toLowerCase().includes(search)) &&
      (filters.status === "All" || user.status === filters.status) &&
      (filters.role === "All" || user.role === filters.role) &&
      (filters.verified === "All" || user.verified === (filters.verified === "Verified")),
  );
}

/** Clamps the requested page to the available range and returns its display metadata. */
export function paginateItems<T>(items: readonly T[], requestedPage: number, pageSize: number): PageSlice<T> {
  if (!Number.isSafeInteger(requestedPage) || requestedPage < 1) {
    throw new RangeError("Page must be a positive integer.");
  }
  if (!Number.isSafeInteger(pageSize) || pageSize < 1) {
    throw new RangeError("Page size must be a positive integer.");
  }

  const pages = Math.max(1, Math.ceil(items.length / pageSize));
  const page = Math.min(requestedPage, pages);
  const offset = (page - 1) * pageSize;
  const end = Math.min(offset + pageSize, items.length);

  return {
    page,
    pages,
    start: items.length === 0 ? 0 : offset + 1,
    end,
    total: items.length,
    items: items.slice(offset, end),
  };
}

/** Builds the user-directory CSV using the same spreadsheet-safe cell handling as audit exports. */
export function serializeUserDirectory(users: readonly UserDirectoryExportRecord[]): string {
  const headers = ["Name", "Email", "Role", "Status", "Verified", "Profile %", "Trust", "Joined", "Last sign-in"];
  const rows: CsvValue[][] = users.map((user) => [
    user.name,
    user.email,
    user.role,
    user.status,
    user.verified ? "Yes" : "No",
    user.profileCompletion,
    user.trust,
    user.joined,
    user.activity,
  ]);

  return serializeCsv(headers, rows);
}
