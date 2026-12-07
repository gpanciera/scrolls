import type { Metadata } from "next";
import CollectionSearch from "@/components/CollectionSearch";
import type { CardScroll } from "@/components/ScrollCard";
import { getCollection } from "@/lib/ochre";

export const metadata: Metadata = { title: "Collection Search" };

export default async function CollectionPage() {
  const collection = await getCollection();
  // Only ship what the search UI needs to the client.
  const scrolls: (CardScroll & { searchText: string })[] = collection.map(
    ({ fields, notes, description, ...card }) => ({
      ...card,
      searchText: [description, ...notes, ...fields.flatMap((f) => f.values)].join(" ").toLowerCase(),
    }),
  );
  return <CollectionSearch scrolls={scrolls} />;
}
