import { PageHeader } from "@/components/ui";
import { requireClub } from "@/lib/data";
import { PostForm } from "./PostForm";

export const metadata = { title: "Post" };

export default async function PostPage({ searchParams }: { searchParams: Promise<{ kind?: string }> }) {
  const { kind } = await searchParams;
  const { club } = await requireClub();
  return (
    <>
      <PageHeader title="Post a request" sub="Three answers and you’re done. The rest is optional." back={{ href: "/board", label: "Board" }} />
      <PostForm clubAges={club.age_groups} defaultKind={kind === "weekly" ? "weekly" : "request"} />
    </>
  );
}
