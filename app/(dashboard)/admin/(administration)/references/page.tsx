import { ReferencesPage } from "@/views/references";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string | string[] }>;
}) {
  const { tab } = await searchParams;
  return <ReferencesPage tab={typeof tab === "string" ? tab : undefined} />;
}
