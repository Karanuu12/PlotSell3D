// Shared types only (safe to import from client code).
export type PlotOverride = {
  status?: string; areaSqFt?: number | null; dimensions?: string | null; facing?: string | null;
  additionalFacings?: string[]; roadWidthFt?: number | null; cornerPlot?: boolean | null;
  recommended?: boolean; priceInr?: number | null; ownerSurname?: string | null;
};
