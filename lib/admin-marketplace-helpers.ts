export type CatalogSkillStatusFilter = "all" | "on" | "off";
export type ListingStatusFilter = "active" | "removed" | "archived" | "all";
export type ListingTypeFilter = "all" | "teach" | "learn";
export type SwapStatusFilter = "all" | "pending" | "accepted" | "closed";

interface CatalogSkillRecord {
  name: string;
  category: string;
  categoryId: string | null;
  isActive: boolean;
  offers: number;
  requests: number;
}

interface CatalogCategoryRecord {
  name: string;
}

interface ListingFilterRecord {
  skillName: string;
  category: string;
  type: "teach" | "learn";
  moderationStatus: "active" | "removed";
  archivedAt: string | null;
  owner: { name: string; username: string };
}

interface SwapFilterRecord {
  status: "pending" | "accepted" | "rejected" | "ignored" | "cancelled";
  sender: { name: string };
  receiver: { name: string };
  senderTeaches: string;
  receiverTeaches: string;
}

export interface CatalogSummary {
  skills: number;
  unused: number;
  off: number;
}

/** Guards a catalog status value received from the generic select callback. */
export function isCatalogSkillStatusFilter(value: string): value is CatalogSkillStatusFilter {
  return value === "all" || value === "on" || value === "off";
}

/** Guards a listing type value received from the generic select callback. */
export function isListingTypeFilter(value: string): value is ListingTypeFilter {
  return value === "all" || value === "teach" || value === "learn";
}

/**
 * Filters skills by the catalog search, category, and active-state controls.
 * Filtering preserves the alphabetical order supplied by the catalog endpoint.
 */
export function filterCatalogSkills<T extends CatalogSkillRecord>(
  skills: readonly T[],
  query: string,
  categoryId: string,
  status: CatalogSkillStatusFilter,
): T[] {
  const search = query.trim().toLowerCase();

  return skills.filter(
    (skill) =>
      (!search || `${skill.name} ${skill.category}`.toLowerCase().includes(search)) &&
      (categoryId === "all" || skill.categoryId === categoryId) &&
      (status === "all" || skill.isActive === (status === "on")),
  );
}

/** Filters categories by name while preserving the endpoint's configured category order. */
export function filterCatalogCategories<T extends CatalogCategoryRecord>(categories: readonly T[], query: string): T[] {
  const search = query.trim().toLowerCase();
  return categories.filter((category) => !search || category.name.toLowerCase().includes(search));
}

/** Calculates the catalog totals shown above the filters, independent of the current search. */
export function summarizeCatalog(skills: readonly CatalogSkillRecord[]): CatalogSummary {
  return {
    skills: skills.length,
    unused: skills.filter((skill) => skill.isActive && skill.offers + skill.requests === 0).length,
    off: skills.filter((skill) => !skill.isActive).length,
  };
}

/**
 * Filters listings using the same status, type, and text rules as the admin endpoint and view.
 * It keeps the endpoint's newest-first order.
 */
export function filterAdminListings<T extends ListingFilterRecord>(
  rows: readonly T[],
  status: ListingStatusFilter,
  type: ListingTypeFilter,
  query: string,
): T[] {
  const search = query.trim().toLowerCase();

  return rows.filter((row) => {
    const matchesStatus =
      status === "all" ||
      (status === "active" && row.moderationStatus === "active" && row.archivedAt === null) ||
      (status === "removed" && row.moderationStatus === "removed") ||
      (status === "archived" && row.archivedAt !== null);
    const matchesType = type === "all" || row.type === type;
    const searchable = `${row.skillName} ${row.category} ${row.owner.name} ${row.owner.username}`.toLowerCase();

    return matchesStatus && matchesType && (!search || searchable.includes(search));
  });
}

/**
 * Filters swap requests by queue status and participant/skill text.
 * The result retains the endpoint's newest-first order.
 */
export function filterAdminSwaps<T extends SwapFilterRecord>(
  rows: readonly T[],
  status: SwapStatusFilter,
  query: string,
): T[] {
  const search = query.trim().toLowerCase();

  return rows.filter((row) => {
    const matchesStatus =
      status === "all" ||
      (status === "pending" && (row.status === "pending" || row.status === "ignored")) ||
      (status === "accepted" && row.status === "accepted") ||
      (status === "closed" && (row.status === "rejected" || row.status === "cancelled"));
    const searchable = `${row.sender.name} ${row.receiver.name} ${row.senderTeaches} ${row.receiverTeaches}`.toLowerCase();

    return matchesStatus && (!search || searchable.includes(search));
  });
}

export type CatalogEditorInput =
  | { kind: "skill"; name: string; description: string; categoryId: string }
  | { kind: "category"; name: string; description: string };

export type CatalogEditorValidation =
  | { valid: true; input: CatalogEditorInput }
  | { valid: false; message: string };

/** Trims and validates catalog form values using the same limits enforced by the catalog API. */
export function validateCatalogEditorInput(input: CatalogEditorInput): CatalogEditorValidation {
  const name = input.name.trim();
  const description = input.description.trim();

  if (name.length < 2) return { valid: false, message: "Enter a name with at least 2 characters." };
  if (name.length > 60) return { valid: false, message: "Use 60 characters or fewer." };
  if (description.length > 300) return { valid: false, message: "Use 300 description characters or fewer." };

  if (input.kind === "skill") {
    const categoryId = input.categoryId.trim();
    if (!categoryId) return { valid: false, message: "Choose a category." };
    return { valid: true, input: { kind: "skill", name, description, categoryId } };
  }

  return { valid: true, input: { kind: "category", name, description } };
}
