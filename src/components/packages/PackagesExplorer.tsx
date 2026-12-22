"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { motion, useReducedMotion, type Variants } from "motion/react";
import { ChevronLeft, ChevronRight, Info, PackageOpen } from "lucide-react";
import { PackageCard } from "@/components/packages/PackageCard";
import {
  PackageFilters,
  type CategoryFilterOption,
  type PackageSort,
  type PriceRangeValue,
} from "@/components/packages/PackageFilters";
import { PackagesGridSkeleton } from "@/components/packages/PackagesGridSkeleton";
import { EmptyState } from "@/components/shared/EmptyState";
import { ErrorState } from "@/components/shared/ErrorState";
import { Spinner } from "@/components/shared/Spinner";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";

const PAGE_SIZE = 12;
const KNOWN_QUERY_KEYS = [
  "search",
  "category",
  "minPrice",
  "maxPrice",
  "sort",
  "page",
] as const;

interface PackageItem {
  key: string;
  id: string | null;
  name: string;
  description: string;
  image: string | null;
  pricePerPerson: number | null;
  minGuests: number | null;
  categoryId: string | null;
  categoryName: string | null;
}

interface PackageListResult {
  packages: PackageItem[];
  total: number;
  page: number;
  totalPages: number;
}

type PackagesState =
  | { status: "loading" }
  | ({ status: "success"; key: string } & PackageListResult)
  | { status: "error"; key: string; message: string };

function getString(
  record: Record<string, unknown>,
  keys: string[],
): string | null {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === "string" && value.trim()) {
      return value.trim();
    }
  }
  return null;
}

function toFiniteNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === "string" && value.trim()) {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }
  return null;
}

function getNumber(
  record: Record<string, unknown>,
  keys: string[],
): number | null {
  for (const key of keys) {
    const parsed = toFiniteNumber(record[key]);
    if (parsed !== null) {
      return parsed;
    }
  }
  return null;
}

function parseNonNegativeNumber(value: string | null): number | null {
  if (!value?.trim()) return null;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) return null;
  return parsed;
}

function extractList(payload: unknown): unknown[] {
  if (Array.isArray(payload)) return payload;

  if (!payload || typeof payload !== "object") return [];

  const record = payload as Record<string, unknown>;

  if (Array.isArray(record.data)) return record.data;
  if (Array.isArray(record.packages)) return record.packages;
  if (Array.isArray(record.categories)) return record.categories;
  if (Array.isArray(record.items)) return record.items;

  if (
    record.data &&
    typeof record.data === "object" &&
    !Array.isArray(record.data)
  ) {
    const data = record.data as Record<string, unknown>;
    if (Array.isArray(data.packages)) return data.packages;
    if (Array.isArray(data.categories)) return data.categories;
    if (Array.isArray(data.items)) return data.items;
    if (Array.isArray(data.data)) return data.data;
  }

  return [];
}

function normalizeCategories(payload: unknown): CategoryFilterOption[] {
  const options: CategoryFilterOption[] = [];
  const seen = new Set<string>();

  for (const item of extractList(payload)) {
    if (!item || typeof item !== "object" || Array.isArray(item)) continue;

    const record = item as Record<string, unknown>;
    const id = getString(record, ["_id", "id"]);
    const name = getString(record, ["name", "title"]);
    const slug = getString(record, ["slug"]);
    const value = slug ?? id;

    if (!name || !value) continue;

    const key = id ?? value;
    if (seen.has(key)) continue;
    seen.add(key);
    options.push({ key, id, value, name });
  }

  return options;
}

function getCategoryInfo(record: Record<string, unknown>) {
  let categoryId = getString(record, ["categoryId"]);
  let categoryName = getString(record, ["categoryName", "categoryLabel"]);

  const rawCategoryId = record.categoryId;
  if (
    rawCategoryId &&
    typeof rawCategoryId === "object" &&
    !Array.isArray(rawCategoryId)
  ) {
    const nested = rawCategoryId as Record<string, unknown>;
    categoryId = getString(nested, ["_id", "id"]) ?? categoryId;
    categoryName = categoryName ?? getString(nested, ["name", "title"]);
  } else if (typeof rawCategoryId === "string" && rawCategoryId.trim()) {
    categoryId = rawCategoryId.trim();
  }

  const rawCategory = record.category;
  if (
    rawCategory &&
    typeof rawCategory === "object" &&
    !Array.isArray(rawCategory)
  ) {
    const nested = rawCategory as Record<string, unknown>;
    categoryName = categoryName ?? getString(nested, ["name", "title"]);
    if (!categoryId) {
      categoryId = getString(nested, ["_id", "id"]);
    }
  } else if (typeof rawCategory === "string" && rawCategory.trim()) {
    const value = rawCategory.trim();
    if (!categoryId) {
      categoryId = value;
    } else if (!categoryName) {
      categoryName = value;
    }
  }

  return { categoryId, categoryName };
}

function normalizePackage(value: unknown, index: number): PackageItem | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return null;
  }

  const record = value as Record<string, unknown>;
  const name = getString(record, ["name", "title"]);
  if (!name) return null;

  const id = getString(record, ["_id", "id"]);
  const { categoryId, categoryName } = getCategoryInfo(record);

  return {
    key: id ?? `${name}-${index}`,
    id,
    name,
    description:
      getString(record, ["description", "shortDescription", "summary"]) ?? "",
    image: getString(record, ["image", "imageUrl", "coverImage"]),
    pricePerPerson: getNumber(record, ["pricePerPerson", "price"]),
    minGuests: getNumber(record, ["minGuests", "minimumGuests"]),
    categoryId,
    categoryName,
  };
}

function normalizePackageList(
  payload: unknown,
  fallbackPage: number,
): PackageListResult {
  let list: unknown = payload;
  let totalRaw: unknown = null;
  let pageRaw: unknown = null;
  let totalPagesRaw: unknown = null;

  if (payload && typeof payload === "object" && !Array.isArray(payload)) {
    const record = payload as Record<string, unknown>;
    totalRaw = record.total;
    pageRaw = record.page;
    totalPagesRaw = record.totalPages;

    if (Array.isArray(record.data)) {
      list = record.data;
    } else if (Array.isArray(record.packages)) {
      list = record.packages;
    } else if (Array.isArray(record.items)) {
      list = record.items;
    } else if (
      record.data &&
      typeof record.data === "object" &&
      !Array.isArray(record.data)
    ) {
      const data = record.data as Record<string, unknown>;
      if (Array.isArray(data.packages)) {
        list = data.packages;
      } else if (Array.isArray(data.items)) {
        list = data.items;
      } else if (Array.isArray(data.data)) {
        list = data.data;
      } else {
        list = [];
      }
      totalRaw = totalRaw ?? data.total;
      pageRaw = pageRaw ?? data.page;
      totalPagesRaw = totalPagesRaw ?? data.totalPages;
    } else {
      list = [];
    }
  }

  const rawList = Array.isArray(list) ? list : [];
  const packages = rawList
    .map((item, index) => normalizePackage(item, index))
    .filter((item): item is PackageItem => item !== null);

  const totalNumber = toFiniteNumber(totalRaw);
  const total =
    totalNumber !== null && totalNumber >= 0
      ? Math.trunc(totalNumber)
      : packages.length;

  const pageNumber = toFiniteNumber(pageRaw);
  const page =
    pageNumber !== null && Number.isInteger(pageNumber) && pageNumber >= 1
      ? pageNumber
      : fallbackPage;

  const totalPagesNumber = toFiniteNumber(totalPagesRaw);
  const computedTotalPages =
    total === 0 ? 0 : Math.max(1, Math.ceil(total / PAGE_SIZE));
  const totalPages =
    totalPagesNumber !== null && totalPagesNumber >= 0
      ? Math.trunc(totalPagesNumber)
      : computedTotalPages;

  return {
    packages,
    total,
    page,
    totalPages: total === 0 ? 0 : Math.max(1, totalPages),
  };
}

function getErrorMessage(error: unknown) {
  if (error instanceof Error && error.message.trim()) {
    return error.message;
  }
  return "We couldn't load catering packages. Please try again.";
}

type PageToken = number | { kind: "ellipsis"; key: string };

function getPageTokens(current: number, totalPages: number): PageToken[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  const tokens: PageToken[] = [1];

  if (current > 4) {
    tokens.push({ kind: "ellipsis", key: "start" });
  }

  const start = Math.max(2, current - 1);
  const end = Math.min(totalPages - 1, current + 1);
  for (let value = start; value <= end; value += 1) {
    tokens.push(value);
  }

  if (current < totalPages - 3) {
    tokens.push({ kind: "ellipsis", key: "end" });
  }

  tokens.push(totalPages);
  return tokens;
}

function Pagination({
  page,
  totalPages,
  onPageChange,
}: {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}) {
  if (totalPages <= 1) return null;

  const tokens = getPageTokens(page, totalPages);

  return (
    <nav
      aria-label="Packages pagination"
      className="mt-10 flex flex-wrap items-center justify-center gap-2"
    >
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => onPageChange(page - 1)}
        disabled={page <= 1}
      >
        <ChevronLeft aria-hidden="true" />
        Previous
      </Button>

      {tokens.map((token) =>
        typeof token === "number" ? (
          <Button
            key={token}
            type="button"
            variant={token === page ? "default" : "outline"}
            size="sm"
            className="min-w-8 px-2"
            aria-label={`Page ${token}`}
            aria-current={token === page ? "page" : undefined}
            onClick={() => onPageChange(token)}
          >
            {token}
          </Button>
        ) : (
          <span
            key={token.key}
            aria-hidden="true"
            className="px-1 text-sm text-muted-foreground"
          >
            &hellip;
          </span>
        ),
      )}

      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => onPageChange(page + 1)}
        disabled={page >= totalPages}
      >
        Next
        <ChevronRight aria-hidden="true" />
      </Button>
    </nav>
  );
}

const gridVariants: Variants = {
  hidden: {},
  show: {
    transition: {
      staggerChildren: 0.05,
    },
  },
};

const cardVariants: Variants = {
  hidden: { opacity: 0, y: 14 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.35, ease: "easeOut" },
  },
};

export function PackagesExplorer() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const prefersReducedMotion = useReducedMotion();

  const [categories, setCategories] = useState<CategoryFilterOption[]>([]);
  const [categoriesError, setCategoriesError] = useState<string | null>(null);
  const [state, setState] = useState<PackagesState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  const search = searchParams.get("search")?.trim() ?? "";
  const category = searchParams.get("category")?.trim() ?? "";
  const rawMinPrice = searchParams.get("minPrice")?.trim() ?? "";
  const rawMaxPrice = searchParams.get("maxPrice")?.trim() ?? "";
  const minPriceValue = parseNonNegativeNumber(rawMinPrice);
  const maxPriceValue = parseNonNegativeNumber(rawMaxPrice);
  const minPrice = minPriceValue !== null ? String(minPriceValue) : "";
  const maxPrice = maxPriceValue !== null ? String(maxPriceValue) : "";

  const rawSort = searchParams.get("sort");
  const sort: PackageSort =
    rawSort === "price_asc" || rawSort === "price_desc"
      ? rawSort
      : "newest";

  const rawPage = Number(searchParams.get("page") ?? "1");
  const page = Number.isInteger(rawPage) && rawPage >= 1 ? rawPage : 1;

  const requestKey = `${search}|${category}|${minPriceValue ?? ""}|${maxPriceValue ?? ""}|${sort}|${page}`;

  const hasActiveFilters = Boolean(
    search || category || rawMinPrice || rawMaxPrice || sort !== "newest",
  );

  const updateSearchParams = useCallback(
    (updater: (params: URLSearchParams) => void) => {
      const currentQuery = searchParams.toString();
      const params = new URLSearchParams(currentQuery);
      updater(params);

      const nextQuery = params.toString();
      if (nextQuery === currentQuery) return;

      router.replace(nextQuery ? `${pathname}?${nextQuery}` : pathname, {
        scroll: false,
      });
    },
    [pathname, router, searchParams],
  );

  const handleSearchChange = useCallback(
    (nextSearch: string) => {
      updateSearchParams((params) => {
        const trimmed = nextSearch.trim();
        if (trimmed) {
          params.set("search", trimmed);
        } else {
          params.delete("search");
        }
        params.delete("page");
      });
    },
    [updateSearchParams],
  );

  const handleCategoryChange = useCallback(
    (nextCategory: string) => {
      updateSearchParams((params) => {
        const trimmed = nextCategory.trim();
        if (trimmed) {
          params.set("category", trimmed);
        } else {
          params.delete("category");
        }
        params.delete("page");
      });
    },
    [updateSearchParams],
  );

  const handlePriceChange = useCallback(
    ({ minPrice: nextMinPrice, maxPrice: nextMaxPrice }: PriceRangeValue) => {
      updateSearchParams((params) => {
        const nextMin = parseNonNegativeNumber(nextMinPrice);
        const nextMax = parseNonNegativeNumber(nextMaxPrice);

        if (nextMin !== null) {
          params.set("minPrice", String(nextMin));
        } else {
          params.delete("minPrice");
        }

        if (nextMax !== null) {
          params.set("maxPrice", String(nextMax));
        } else {
          params.delete("maxPrice");
        }

        params.delete("page");
      });
    },
    [updateSearchParams],
  );

  const handleSortChange = useCallback(
    (nextSort: PackageSort) => {
      updateSearchParams((params) => {
        if (nextSort === "newest") {
          params.delete("sort");
        } else {
          params.set("sort", nextSort);
        }
        params.delete("page");
      });
    },
    [updateSearchParams],
  );

  const handlePageChange = useCallback(
    (nextPage: number) => {
      if (!Number.isInteger(nextPage) || nextPage < 1) return;

      updateSearchParams((params) => {
        if (nextPage === 1) {
          params.delete("page");
        } else {
          params.set("page", String(nextPage));
        }
      });
    },
    [updateSearchParams],
  );

  const handleClearFilters = useCallback(() => {
    updateSearchParams((params) => {
      for (const key of KNOWN_QUERY_KEYS) {
        params.delete(key);
      }
    });
  }, [updateSearchParams]);

  useEffect(() => {
    let active = true;

    async function loadCategories() {
      setCategoriesError(null);
      try {
        const payload = await api.get<unknown>("/categories", {
          token: null,
          cache: "no-store",
        });
        if (!active) return;
        setCategories(normalizeCategories(payload));
      } catch {
        if (!active) return;
        setCategories([]);
        setCategoriesError(
          "We couldn't load category filters right now. You can still search and browse packages with the other filters.",
        );
      }
    }

    void loadCategories();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;

    async function loadPackages() {
      try {
        const query: Record<string, string | number> = {
          page,
          limit: PAGE_SIZE,
          sort,
        };

        if (search) query.search = search;
        if (category) query.category = category;
        if (minPriceValue !== null) query.minPrice = minPriceValue;
        if (maxPriceValue !== null) query.maxPrice = maxPriceValue;

        const payload = await api.get<unknown>("/packages", {
          query,
          token: null,
          cache: "no-store",
        });
        if (!active) return;

        const result = normalizePackageList(payload, page);
        setState({ status: "success", key: requestKey, ...result });
      } catch (error) {
        if (!active) return;
        setState({
          status: "error",
          key: requestKey,
          message: getErrorMessage(error),
        });
      }
    }

    void loadPackages();

    return () => {
      active = false;
    };
  }, [
    attempt,
    category,
    maxPriceValue,
    minPriceValue,
    page,
    requestKey,
    search,
    sort,
  ]);

  const categoryNames = useMemo(() => {
    const map = new Map<string, string>();
    for (const option of categories) {
      if (option.id) map.set(option.id, option.name);
      map.set(option.value, option.name);
    }
    return map;
  }, [categories]);

  const matchedSuccess =
    state.status === "success" && state.key === requestKey ? state : null;
  const matchedError =
    state.status === "error" && state.key === requestKey
      ? state.message
      : null;
  const isLoading =
    state.status === "loading" ||
    ((state.status === "success" || state.status === "error") &&
      state.key !== requestKey);

  function handleRetry() {
    setState({ status: "loading" });
    setAttempt((current) => current + 1);
  }

  const resultPage = matchedSuccess?.page ?? page;
  const packageCount = matchedSuccess?.packages.length ?? 0;
  const rangeStart =
    matchedSuccess && matchedSuccess.total > 0 && packageCount > 0
      ? (resultPage - 1) * PAGE_SIZE + 1
      : 0;
  const rangeEnd =
    matchedSuccess && packageCount > 0
      ? Math.min(rangeStart + packageCount - 1, matchedSuccess.total)
      : 0;

  const isOutOfRangePage = Boolean(
    matchedSuccess &&
      matchedSuccess.total > 0 &&
      matchedSuccess.packages.length === 0,
  );

  const emptyTitle = isOutOfRangePage
    ? "No packages on this page"
    : hasActiveFilters
      ? "No packages match your filters"
      : "No catering packages yet";

  const emptyDescription = isOutOfRangePage
    ? "This page is beyond the available results. Head back to the first page to keep browsing."
    : hasActiveFilters
      ? "Try adjusting your search, category, or price range to discover more catering options."
      : "Our catering partners are preparing new menus. Check back soon for fresh packages.";

  const emptyAction = isOutOfRangePage ? (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={() => handlePageChange(1)}
    >
      Back to first page
    </Button>
  ) : hasActiveFilters ? (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={handleClearFilters}
    >
      Clear Filters
    </Button>
  ) : undefined;

  return (
    <div>
      <PackageFilters
        search={search}
        category={category}
        minPrice={minPrice}
        maxPrice={maxPrice}
        sort={sort}
        categories={categories}
        onSearchChange={handleSearchChange}
        onCategoryChange={handleCategoryChange}
        onPriceChange={handlePriceChange}
        onSortChange={handleSortChange}
        onClear={handleClearFilters}
      />

      {categoriesError && (
        <p
          role="status"
          className="mt-3 flex items-start gap-2.5 rounded-xl border border-border bg-card px-4 py-3 text-sm leading-relaxed text-muted-foreground"
        >
          <Info
            className="mt-0.5 size-4 shrink-0 text-primary"
            aria-hidden="true"
          />
          {categoriesError}
        </p>
      )}

      <div
        aria-live="polite"
        className="mt-8 flex min-h-6 flex-wrap items-center justify-between gap-3"
      >
        {isLoading && (
          <div
            role="status"
            className="flex items-center gap-2 text-sm text-muted-foreground"
          >
            <Spinner size="sm" />
            Loading packages...
          </div>
        )}

        {!isLoading && matchedError && (
          <p className="text-sm text-muted-foreground">
            Unable to load packages.
          </p>
        )}

        {!isLoading && matchedSuccess && (
          <p role="status" className="text-sm text-muted-foreground">
            <span className="font-semibold text-foreground">
              {matchedSuccess.total}
            </span>{" "}
            {matchedSuccess.total === 1 ? "package" : "packages"} found
            {packageCount > 0 && (
              <span>
                {" "}
                &middot; Showing {rangeStart}&ndash;{rangeEnd}
              </span>
            )}
          </p>
        )}
      </div>

      <div className="mt-5">
        {isLoading && <PackagesGridSkeleton />}

        {!isLoading && matchedError && (
          <ErrorState
            title="We couldn't load catering packages"
            description={matchedError}
            onRetry={handleRetry}
            action={
              hasActiveFilters ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleClearFilters}
                >
                  Clear Filters
                </Button>
              ) : undefined
            }
          />
        )}

        {!isLoading && matchedSuccess && packageCount === 0 && (
          <EmptyState
            icon={<PackageOpen className="size-6" aria-hidden="true" />}
            title={emptyTitle}
            description={emptyDescription}
            action={emptyAction}
          />
        )}

        {!isLoading && matchedSuccess && packageCount > 0 && (
          <motion.ul
            key={requestKey}
            variants={gridVariants}
            initial={prefersReducedMotion ? false : "hidden"}
            animate="show"
            className="grid auto-rows-fr gap-5 sm:grid-cols-2 lg:grid-cols-3"
          >
            {matchedSuccess.packages.map((pkg) => (
              <motion.li
                key={pkg.key}
                variants={cardVariants}
                className="h-full"
              >
                <PackageCard
                  id={pkg.id}
                  name={pkg.name}
                  description={pkg.description}
                  image={pkg.image}
                  pricePerPerson={pkg.pricePerPerson}
                  minGuests={pkg.minGuests}
                  categoryName={
                    pkg.categoryName ??
                    (pkg.categoryId
                      ? categoryNames.get(pkg.categoryId)
                      : null)
                  }
                />
              </motion.li>
            ))}
          </motion.ul>
        )}
      </div>

      {!isLoading &&
        matchedSuccess &&
        packageCount > 0 &&
        matchedSuccess.totalPages > 1 && (
          <Pagination
            page={resultPage}
            totalPages={matchedSuccess.totalPages}
            onPageChange={handlePageChange}
          />
        )}
    </div>
  );
}
