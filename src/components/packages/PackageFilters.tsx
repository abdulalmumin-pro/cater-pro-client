"use client";

import { useEffect, useRef } from "react";
import { ChevronDown, RotateCcw, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type PackageSort = "newest" | "price_asc" | "price_desc";

export interface CategoryFilterOption {
  key: string;
  id: string | null;
  value: string;
  name: string;
}

export interface PriceRangeValue {
  minPrice: string;
  maxPrice: string;
}

interface PackageFiltersProps {
  search: string;
  category: string;
  minPrice: string;
  maxPrice: string;
  sort: PackageSort;
  categories: CategoryFilterOption[];
  onSearchChange: (value: string) => void;
  onCategoryChange: (value: string) => void;
  onPriceChange: (value: PriceRangeValue) => void;
  onSortChange: (value: PackageSort) => void;
  onClear: () => void;
}

const SEARCH_DEBOUNCE_MS = 400;
const PRICE_DEBOUNCE_MS = 450;

const fieldBase =
  "h-10 w-full min-w-0 rounded-lg border border-input bg-background text-sm text-foreground shadow-xs outline-none transition-colors placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-ring/25 disabled:cursor-not-allowed disabled:opacity-60";
const labelClass = "block text-sm font-medium text-foreground";

function normalizePriceInput(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return "";
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || parsed < 0) return "";
  return String(parsed);
}

export function PackageFilters({
  search,
  category,
  minPrice,
  maxPrice,
  sort,
  categories,
  onSearchChange,
  onCategoryChange,
  onPriceChange,
  onSortChange,
  onClear,
}: PackageFiltersProps) {
  const searchInputRef = useRef<HTMLInputElement>(null);
  const minPriceInputRef = useRef<HTMLInputElement>(null);
  const maxPriceInputRef = useRef<HTMLInputElement>(null);
  const searchTimerRef = useRef<number | null>(null);
  const priceTimerRef = useRef<number | null>(null);
  const onSearchChangeRef = useRef(onSearchChange);
  const onPriceChangeRef = useRef(onPriceChange);

  useEffect(() => {
    onSearchChangeRef.current = onSearchChange;
    onPriceChangeRef.current = onPriceChange;
  });

  useEffect(() => {
    const input = searchInputRef.current;
    if (!input) return;

    if (input.value !== search) {
      input.value = search;
      if (searchTimerRef.current !== null) {
        window.clearTimeout(searchTimerRef.current);
        searchTimerRef.current = null;
      }
    }
  }, [search]);

  useEffect(() => {
    const minInput = minPriceInputRef.current;
    const maxInput = maxPriceInputRef.current;
    let changed = false;

    if (minInput && minInput.value !== minPrice) {
      minInput.value = minPrice;
      changed = true;
    }

    if (maxInput && maxInput.value !== maxPrice) {
      maxInput.value = maxPrice;
      changed = true;
    }

    if (changed && priceTimerRef.current !== null) {
      window.clearTimeout(priceTimerRef.current);
      priceTimerRef.current = null;
    }
  }, [maxPrice, minPrice]);

  useEffect(() => {
    return () => {
      if (searchTimerRef.current !== null) {
        window.clearTimeout(searchTimerRef.current);
      }
      if (priceTimerRef.current !== null) {
        window.clearTimeout(priceTimerRef.current);
      }
    };
  }, []);

  function handleSearchInputChange(value: string) {
    if (searchTimerRef.current !== null) {
      window.clearTimeout(searchTimerRef.current);
    }

    searchTimerRef.current = window.setTimeout(() => {
      searchTimerRef.current = null;
      onSearchChangeRef.current(value.trim());
    }, SEARCH_DEBOUNCE_MS);
  }

  function schedulePriceChange() {
    if (priceTimerRef.current !== null) {
      window.clearTimeout(priceTimerRef.current);
    }

    priceTimerRef.current = window.setTimeout(() => {
      priceTimerRef.current = null;
      onPriceChangeRef.current({
        minPrice: normalizePriceInput(minPriceInputRef.current?.value ?? ""),
        maxPrice: normalizePriceInput(maxPriceInputRef.current?.value ?? ""),
      });
    }, PRICE_DEBOUNCE_MS);
  }

  function handlePriceInputChange(
    event: React.ChangeEvent<HTMLInputElement>,
  ) {
    const { value } = event.currentTarget;
    if (value !== "" && Number(value) < 0) {
      event.currentTarget.value = "";
    }
    schedulePriceChange();
  }

  function handleClearFilters() {
    if (searchInputRef.current) searchInputRef.current.value = "";
    if (minPriceInputRef.current) minPriceInputRef.current.value = "";
    if (maxPriceInputRef.current) maxPriceInputRef.current.value = "";

    if (searchTimerRef.current !== null) {
      window.clearTimeout(searchTimerRef.current);
      searchTimerRef.current = null;
    }
    if (priceTimerRef.current !== null) {
      window.clearTimeout(priceTimerRef.current);
      priceTimerRef.current = null;
    }

    onClear();
  }

  const selectedCategoryValue =
    categories.find(
      (option) => option.value === category || option.id === category,
    )?.value ?? category;

  const hasSelectedCategoryOption =
    selectedCategoryValue === "" ||
    categories.some((option) => option.value === selectedCategoryValue);

  return (
    <section
      aria-label="Filter catering packages"
      className="rounded-2xl border border-border bg-card p-4 shadow-xs sm:p-5"
    >
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div className="space-y-1.5 md:col-span-2 xl:col-span-1">
          <label htmlFor="packages-search" className={labelClass}>
            Search packages
          </label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              ref={searchInputRef}
              id="packages-search"
              type="search"
              defaultValue={search}
              onChange={(event) => handleSearchInputChange(event.target.value)}
              placeholder="Search by package name..."
              autoComplete="off"
              className={cn(fieldBase, "pl-9 pr-3")}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="packages-category" className={labelClass}>
            Category
          </label>
          <div className="relative">
            <select
              id="packages-category"
              value={selectedCategoryValue}
              onChange={(event) => onCategoryChange(event.target.value)}
              className={cn(fieldBase, "appearance-none pl-3 pr-9")}
            >
              <option value="">All categories</option>
              {categories.map((option) => (
                <option key={option.key} value={option.value}>
                  {option.name}
                </option>
              ))}
              {!hasSelectedCategoryOption && (
                <option value={selectedCategoryValue}>
                  {selectedCategoryValue}
                </option>
              )}
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
          </div>
        </div>

        <fieldset className="min-w-0 space-y-1.5">
          <legend className={labelClass}>Price range (৳ per person)</legend>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="packages-min-price" className="sr-only">
                Minimum price per person
              </label>
              <input
                ref={minPriceInputRef}
                id="packages-min-price"
                type="number"
                inputMode="decimal"
                min={0}
                step="any"
                defaultValue={minPrice}
                onChange={handlePriceInputChange}
                placeholder="Min"
                className={cn(fieldBase, "px-3")}
              />
            </div>
            <div>
              <label htmlFor="packages-max-price" className="sr-only">
                Maximum price per person
              </label>
              <input
                ref={maxPriceInputRef}
                id="packages-max-price"
                type="number"
                inputMode="decimal"
                min={0}
                step="any"
                defaultValue={maxPrice}
                onChange={handlePriceInputChange}
                placeholder="Max"
                className={cn(fieldBase, "px-3")}
              />
            </div>
          </div>
        </fieldset>

        <div className="space-y-1.5">
          <label htmlFor="packages-sort" className={labelClass}>
            Sort by
          </label>
          <div className="relative">
            <select
              id="packages-sort"
              value={sort}
              onChange={(event) =>
                onSortChange(event.target.value as PackageSort)
              }
              className={cn(fieldBase, "appearance-none pl-3 pr-9")}
            >
              <option value="newest">Newest</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-4">
        <p className="text-xs text-muted-foreground">
          Results update automatically from the server.
        </p>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleClearFilters}
        >
          <RotateCcw aria-hidden="true" />
          Clear Filters
        </Button>
      </div>
    </section>
  );
}
