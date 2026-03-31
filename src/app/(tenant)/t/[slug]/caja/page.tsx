import ModuleGuard from "@/components/layout/ModuleGuard";
import POSClient from "./_components/POSClient";

export default function CajaPage({ params }: { params: { slug: string } }) {
  return (
    <ModuleGuard moduleKey="caja">
      <POSClient slug={params.slug} />
    </ModuleGuard>
  );
}
