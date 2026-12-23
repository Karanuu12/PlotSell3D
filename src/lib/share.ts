import { PROJECT, areaLabel, formatAreaDual, type Plot } from '@/config/project';
import { MANIFEST } from '@/config/project';

export const plotUrl = (plotId: string) => {
  if (typeof window === 'undefined') return '';
  return `${location.origin}/projects/${PROJECT.projectId}?plot=${plotId}`;
};
export function whatsappLink(plot: Plot): string | null {
  const num = PROJECT.whatsappNumber.replace(/[^\d]/g, '');
  if (!num) return null;
  const bits = [`Hello, I am interested in Plot ${plot.plotNumber} at ${PROJECT.projectName}.`];
  if (plot.areaSqFt) bits.push(`Area: ${formatAreaDual(plot.areaSqFt)}.`);
  if (plot.primaryFacing) bits.push(`Facing: ${plot.primaryFacing}.`);
  bits.push('Please share additional details and arrange a site visit.', plotUrl(plot.id));
  return `https://wa.me/${num}?text=${encodeURIComponent(bits.join(' '))}`;
}
export const whatsappGeneral = () => {
  const num = PROJECT.whatsappNumber.replace(/[^\d]/g, '');
  return num ? `https://wa.me/${num}?text=${encodeURIComponent(`Hello, I am interested in ${PROJECT.projectName}. Please share details.`)}` : null;
};

export interface GalleryImage { imageId: string; title: string; caption: string | null; type: string; variants: Record<string, string>; verificationStatus: string; associatedPlotIds?: string[]; x?: number | null; y?: number | null }
export function imagesForPlot(plot: Plot): { plotImages: GalleryImage[]; general: GalleryImage[]; all: GalleryImage[] } {
  const all: GalleryImage[] = MANIFEST.gallery;
  const explicit = all.filter(g => (g.associatedPlotIds ?? []).includes(plot.id));
  const withCoords = all.filter(g => g.x != null && g.y != null && !explicit.find(e => e.imageId === g.imageId));
  const near = withCoords.map(g => ({ g, d: Math.hypot((g.x ?? 0) - plot.centroid.x, (g.y ?? 0) - plot.centroid.y) }))
    .filter(x => x.d <= (MANIFEST.galleryMaxDistancePx ?? 900)).sort((a, b) => a.d - b.d).slice(0, 8).map(x => x.g);
  const plotImages = [...explicit, ...near];
  const general = all.filter(g => !plotImages.find(p => p.imageId === g.imageId));
  return { plotImages, general, all };
}
