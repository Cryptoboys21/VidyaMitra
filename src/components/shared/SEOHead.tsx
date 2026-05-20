import { Helmet } from "react-helmet-async";

interface SEOHeadProps {
  title?: string;
  description?: string;
  canonical?: string;
  ogImage?: string;
  ogType?: string;
  schema?: any;
  noIndex?: boolean;
}

export default function SEOHead({
  title = "VidyaMitra - Your AI Companion for Learning",
  description = "From School to PhD — your AI tutors for every subject. Upload your syllabus and get personalized learning paths.",
  canonical = typeof window !== "undefined" ? window.location.href : undefined,
  ogImage,
  ogType = "website",
  schema,
  noIndex = false,
}: SEOHeadProps) {
  const fullTitle = title.includes("VidyaMitra") ? title : `${title} | VidyaMitra`;

  return (
    <Helmet>
      <title>{fullTitle}</title>
      <meta name="title" content={fullTitle} />
      <meta name="description" content={description} />
      {canonical && <link rel="canonical" href={canonical} />}

      <meta property="og:type" content={ogType} />
      {canonical && <meta property="og:url" content={canonical} />}
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      {ogImage && <meta property="og:image" content={ogImage} />}
      <meta property="og:site_name" content="VidyaMitra" />

      <meta property="twitter:card" content="summary_large_image" />
      {canonical && <meta property="twitter:url" content={canonical} />}
      <meta property="twitter:title" content={fullTitle} />
      <meta property="twitter:description" content={description} />
      {ogImage && <meta property="twitter:image" content={ogImage} />}

      <meta name="robots" content={noIndex ? "noindex, nofollow" : "index, follow"} />
      <meta name="language" content="English" />
      <meta name="author" content="VidyaMitra" />

      {schema && (
        <script type="application/ld+json">{JSON.stringify(schema)}</script>
      )}
    </Helmet>
  );
}
