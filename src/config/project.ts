import { z } from 'zod';
import manifestRaw from '@/generated/manifest.json';
import plotsRaw from '@/data/plots.json';
import amenitiesRaw from '@/data/amenities.json';
import builderRaw from '@/data/builder.json';

/** Central highlight / dimming config — single source of truth, never hardcode elsewhere. */
export const HIGHLIGHT = {
  dimBrightness: (manifestRaw as any).dimBrightness as number, // 0.65: rest darkens 35% while active plot stays lit
  filterDimBrightness: 0.9,
  transitionMs: 240, dimTransitionMs: 300,
  longPressMs: 300, tapMoveThresholdPx: 8,
} as const;

export const FEATURES = {
  interactiveMasterplan: true, plotHighlighting: true, plotFilters: true, plotSearch: true,
  featuredPlots: true, guidedFinder: true, plotShortlist: true, plotComparison: true,
  imageGallery: true, plotSharing: true, whatsappEnquiry: true, siteVisitEnquiry: true,
  publicPricing: false, explore3D: false, cinematicTour: false, geographicMap: false,
  adminDashboard: false, analytics: false, crmIntegration: false, multilingual: false,
} as const;

export type Availability = 'available' | 'reserved' | 'sold' | 'not_released' | 'unknown';
export const STATUS_LABEL: Record<Availability, string> = {
  available: 'Available', reserved: 'Booked', sold: 'Sold', not_released: 'Not released', unknown: 'Status to be confirmed',
};

export const BUILDER = builderRaw as any;
export const IS_DEMO_DATA: boolean = (plotsRaw as any).isDemoData ?? BUILDER.project?.isDemoData ?? false;
export const PROJECT = {
  projectId: 'sanmitra-akkalkot-gramin',
  builderName: BUILDER.name,
  projectName: BUILDER.project.nameShort,
  projectNameFull: BUILDER.project.name,
  whatsappNumber: BUILDER.whatsappNumber,
  phoneDisplay: BUILDER.phoneDisplay,
  enquiryEndpoint: '/api/enquiry',
  northVerified: false,
  registration: null as null | { label: string; value: string; url?: string },
  sanctionRef: BUILDER.project.sanctionRef,
  amenities: [] as { name: string; status: 'existing' | 'under_development' | 'proposed'; detail?: string }[],
  location: { label: BUILDER.project.location, url: BUILDER.mapsQuery },
};

const PlotInventory = z.object({
  id: z.string(),
  areaSqFt: z.number().positive().nullable().default(null),
  dimensions: z.string().nullable().default(null),
  facing: z.string().nullable().default(null),
  primaryFacing: z.string().nullable().default(null).optional(),
  additionalFacings: z.array(z.string()).default([]),
  frontageSqFt: z.number().nullable().default(null),
  roadWidthFt: z.number().nullable().default(null),
  isCornerPlot: z.boolean().nullable().default(null),
  parkFacing: z.boolean().nullable().default(null),
  phaseId: z.string().nullable().default(null),
  availabilityDemo: z.boolean().default(false),
  status: z.enum(['available', 'reserved', 'sold', 'not_released', 'unknown']).optional(),
  availability: z.enum(['available', 'reserved', 'sold', 'not_released', 'unknown']).optional(),
  priceInr: z.number().nullable().default(null),
  recommended: z.boolean().default(false),
  featured: z.boolean().default(false),
  featuredPriority: z.number().nullable().default(null),
  featuredReason: z.string().nullable().default(null),
  verificationStatus: z.string().default('unverified'),
});
export type PlotInventory = z.infer<typeof PlotInventory>;

export interface Plot extends Omit<PlotInventory, 'status' | 'availability'> {
  plotNumber: number;
  areaSqMSource?: number | null;
  roadWidthMSource?: number | null;
  status: Availability;
  cornerPlot: boolean | null;
  enhancedAsset: string;
  crop: { left: number; top: number; width: number; height: number };
  bounds: { x: number; y: number; width: number; height: number };
  centroid: { x: number; y: number };
}
const overrides = new Map<string, any>((((plotsRaw as any).plots ?? [])).map((p: any) => [p.id, p]));
export const PLOTS: Plot[] = (manifestRaw as any).plots.map((g: any) => {
  const inv: any = PlotInventory.parse({ id: g.id, ...(overrides.get(g.id) ?? {}) });
  const status: Availability = inv.status ?? inv.availability ?? 'unknown';
  return {
    ...inv, status, primaryFacing: inv.primaryFacing ?? inv.facing ?? null,
    cornerPlot: inv.isCornerPlot ?? null,
    plotNumber: g.plotNumber, enhancedAsset: g.enhancedAsset, crop: g.crop, bounds: g.bounds, centroid: g.centroid,
  };
});
export const PLOT_BY_ID = new Map(PLOTS.map(p => [p.plotNumber, p]));
export const PLOT_BY_STR_ID = new Map(PLOTS.map(p => [p.id, p]));
export const MANIFEST = manifestRaw as any;
export const areaLabel = (p: Plot) => p.areaSqFt ? `${p.areaSqFt.toLocaleString('en-IN')} sq ft` : 'Area to be confirmed';
export const hasPublicPricing = FEATURES.publicPricing && PLOTS.some(p => p.priceInr != null);
export const RECOMMENDED_PLOT_NUMBERS: number[] = (plotsRaw as any).recommendedPlotNumbers ?? PLOTS.filter(p => p.recommended).map(p => p.plotNumber);

export interface Amenity {
  id: string; name: string; areaSqFt: number | null; areaSqM: number | null;
  description: string; polygon: [number, number][] | null; images: string[];
  crop?: { left: number; top: number; width: number; height: number }; cutout?: string; centroid?: { x: number; y: number };
  bounds?: { x: number; y: number; width: number; height: number };
}
export const AMENITIES: Amenity[] = (amenitiesRaw as any[]).map((a: any) => ({
  ...a,
  bounds: a.polygon ? {
    x: Math.min(...a.polygon.map((p: any) => p[0])), y: Math.min(...a.polygon.map((p: any) => p[1])),
    width: Math.max(...a.polygon.map((p: any) => p[0])) - Math.min(...a.polygon.map((p: any) => p[0])),
    height: Math.max(...a.polygon.map((p: any) => p[1])) - Math.min(...a.polygon.map((p: any) => p[1])),
  } : undefined,
}));
export const AMENITY_BY_ID = new Map(AMENITIES.map(a => [a.id, a]));

// Baked category overlays (scripts/build-glow-assets.mjs): hard-edged outlines + greyscale, no CSS blur.
import glowManifestRaw from '@/generated/glow-manifest.json';
export interface GlowEntry { url: string; left: number; top: number; width: number; height: number }
export const GLOW: Record<string, Partial<Record<'recommended' | 'grey' | 'East' | 'North' | 'West' | 'South', GlowEntry>>> = glowManifestRaw as any;
export const FACING_GLOW_COLORS: Record<string, string> = { East: '#14B8A6', North: '#3896C8', West: '#6E82A5', South: '#C67C3C', recommended: '#E8B84B' };
