import { Suspense } from "react";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { fetchCreatorWebsiteByUsername } from "@/lib/workspace";
import { CreatorSiteView } from "@/components/creator/CreatorSiteView";

async function CreatorContent({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  await connection();
  const { username } = await params;
  const supabase = await createClient();
  const bundle = await fetchCreatorWebsiteByUsername(supabase, username);

  if (!bundle) {
    notFound();
  }

  return (
    <CreatorSiteView
      profile={bundle.profile}
      highlights={bundle.highlights}
      posts={bundle.posts}
      plans={bundle.plans}
    />
  );
}

export default function CreatorPublicPage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white p-8 text-sm text-[#5f5f69]">Loading creator page...</div>}>
      <CreatorContent params={params} />
    </Suspense>
  );
}
