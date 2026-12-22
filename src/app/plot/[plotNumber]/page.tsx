import { notFound } from 'next/navigation';
import { PLOTS } from '@/config/project';
import PlotDetail from '@/components/plots/PlotDetail';

export default async function PlotPage({ params }: { params: Promise<{ plotNumber: string }> }) {
  const { plotNumber } = await params;
  const n = Number(plotNumber);
  const plot = PLOTS.find(p => p.plotNumber === n);
  if (!plot) notFound();
  return <PlotDetail plot={plot} />;
}
