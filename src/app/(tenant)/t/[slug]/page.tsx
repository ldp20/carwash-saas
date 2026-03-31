import { redirect } from "next/navigation";

export default function TenantRoot({ params }: { params: { slug: string } }) {
  redirect(`/t/${params.slug}/dashboard`);
}
