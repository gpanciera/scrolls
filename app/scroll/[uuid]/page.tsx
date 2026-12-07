import type { Metadata } from "next";
import { notFound } from "next/navigation";
import BackLink from "@/components/BackLink";
import ScrollViewer from "@/components/ScrollViewer";
import { resolveManifest } from "@/lib/iiif";
import { getCollection, getScroll } from "@/lib/ochre";
import styles from "./page.module.css";

export async function generateStaticParams() {
  const collection = await getCollection();
  return collection.map((s) => ({ uuid: s.uuid }));
}

export async function generateMetadata({ params }: PageProps<"/scroll/[uuid]">): Promise<Metadata> {
  const scroll = await getScroll((await params).uuid);
  return { title: scroll?.title ?? "Scroll", description: scroll?.description ?? undefined };
}

export default async function ScrollPage({ params }: PageProps<"/scroll/[uuid]">) {
  const scroll = await getScroll((await params).uuid);
  // console.log("🚀 ~ scroll:", scroll);
  if (!scroll) notFound();
  const manifest = await resolveManifest(scroll);
  // console.log("🚀 ~ manifest:", manifest);

  return (
    <>
      <div className={styles.header}>
        <BackLink className={styles.back} />
        <h1 className={styles.title}>{scroll.title}</h1>
      </div>

      {manifest ? (
        <ScrollViewer manifest={manifest} label={scroll.title} />
      ) : (
        <div className={styles.noImage}>No image is available for this scroll.</div>
      )}

      <div className={styles.body}>
        <dl className={styles.metadata}>
          {scroll.fields.map((field) => (
            <div key={field.label} className={styles.row}>
              <dt className={styles.label}>{field.label}</dt>
              <dd className={styles.value}>
                {field.values.some((v) => v.length > 120)
                  ? field.values.map((v, i) => <p key={i}>{v}</p>) // long text, e.g. notes
                  : field.values.join("; ")}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </>
  );
}
