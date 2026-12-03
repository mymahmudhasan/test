import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { GlassCard, Section } from "@/components/ui-bits";
import { Calendar, ArrowLeft, BookOpen, Loader2 } from "lucide-react";

export const Route = createFileRoute("/blog/$slug")({
  loader: async ({ params }) => {
    const { data } = await supabase
      .from("blogs")
      .select("id,title,content,excerpt,image_url,meta_title,meta_description,published_at")
      .eq("slug", params.slug)
      .maybeSingle();
    return { post: data };
  },
  head: ({ loaderData }) => {
    const p = loaderData?.post;
    return {
      meta: [
        { title: `${p?.meta_title || p?.title || "Article"} — AuraTrade Ai` },
        { name: "description", content: p?.meta_description || p?.excerpt || "Read our latest article." },
      ],
    };
  },
  component: BlogPostPage,
});

function BlogPostPage() {
  const { post } = Route.useLoaderData();
  const [loading, setLoading] = useState(!post);
  const [localPost, setLocalPost] = useState(post);

  useEffect(() => {
    if (localPost) return;
    const slug = Route.useParams().slug;
    supabase
      .from("blogs")
      .select("id,title,content,excerpt,image_url,meta_title,meta_description,published_at")
      .eq("slug", slug)
      .maybeSingle()
      .then(({ data }) => {
        if (data) setLocalPost(data);
        setLoading(false);
      });
  }, [localPost]);

  const formatDate = (isoStr: string | null) => {
    if (!isoStr) return "";
    return new Date(isoStr).toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
    });
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-32">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
        <p className="text-sm text-muted-foreground mt-2">Loading article...</p>
      </div>
    );
  }

  if (!localPost) {
    return (
      <div className="mx-auto max-w-xl px-5 py-20 text-center">
        <GlassCard className="p-8">
          <BookOpen className="w-12 h-12 text-destructive mx-auto mb-4" />
          <h2 className="text-xl font-bold">Article not found</h2>
          <p className="text-sm text-muted-foreground mt-2">
            The article you are looking for does not exist or may have been removed.
          </p>
          <Link to="/blog" className="mt-6 inline-flex items-center gap-1 text-xs text-primary font-bold hover:underline">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to blog list
          </Link>
        </GlassCard>
      </div>
    );
  }

  return (
    <article className="mx-auto max-w-4xl px-5 py-10 md:py-16">
      <div className="mb-6">
        <Link
          to="/blog"
          className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground font-semibold transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to all articles
        </Link>
      </div>

      <div className="mb-8">
        <div className="flex items-center gap-2 text-xs text-primary mb-3 font-semibold uppercase tracking-wider">
          <BookOpen className="w-3.5 h-3.5" /> Insights
          <span className="text-muted-foreground/60">•</span>
          <span className="text-muted-foreground font-normal normal-case flex items-center gap-1">
            <Calendar className="w-3.5 h-3.5" /> {formatDate(localPost.published_at)}
          </span>
        </div>
        <h1 className="text-3xl md:text-5xl font-black tracking-tight leading-tight text-white">
          {localPost.title}
        </h1>
        {localPost.excerpt && (
          <p className="text-base sm:text-lg text-muted-foreground mt-4 leading-relaxed font-medium border-l-2 border-primary/40 pl-4">
            {localPost.excerpt}
          </p>
        )}
      </div>

      {localPost.image_url && (
        <div className="rounded-3xl border border-border/40 overflow-hidden aspect-[21/9] w-full bg-white/5 mb-10 shadow-lg">
          <img src={localPost.image_url} alt={localPost.title} className="object-cover w-full h-full" />
        </div>
      )}

      {/* Render raw html content styled using standard markdown elements */}
      <GlassCard className="p-6 sm:p-10 leading-relaxed text-muted-foreground">
        <div 
          className="rich-text-content space-y-6 text-sm sm:text-base text-muted-foreground"
          dangerouslySetInnerHTML={{ __html: localPost.content || "" }}
        />
      </GlassCard>
    </article>
  );
}
