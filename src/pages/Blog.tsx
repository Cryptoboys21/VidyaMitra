import { useNavigate } from "react-router-dom";
import { ArrowLeft, Calendar, Clock, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Footer } from "@/components/shared/Footer";
import { useTranslation } from "@/hooks/useTranslation";
import SEOHead from "@/components/shared/SEOHead";

export default function Blog() {
  const navigate = useNavigate();
  const { t } = useTranslation();

  const blogPosts = [
    {
      id: 1,
      title: t('blog.posts.aiVsTutor.title') || "Why AI Tutors Are Better Than Private Tutors (And When They're Not)",
      excerpt: t('blog.posts.aiVsTutor.excerpt') || "A honest comparison of AI-powered learning vs traditional tutoring, including the strengths and limitations of each approach.",
      date: "2024-12-15",
      readTime: "5 min read",
      author: "Dr. Priya Sharma",
      category: "Education Technology",
      image: "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=800&q=80"
    },
    {
      id: 2,
      title: t('blog.posts.progressiveHints.title') || "The Science Behind Progressive Hints: Why They Work Better Than Answers",
      excerpt: t('blog.posts.progressiveHints.excerpt') || "Research shows that progressive hints lead to 3x better retention compared to direct answers. Here's the psychology behind it.",
      date: "2024-12-10",
      readTime: "7 min read",
      author: "Rajesh Kumar",
      category: "Learning Psychology",
      image: "https://images.unsplash.com/photo-1434030216411-0b793f4b4173?auto=format&fit=crop&w=800&q=80"
    },
    {
      id: 3,
      title: t('blog.posts.parentGuide.title') || "Parent's Guide: How to Support Your Child's AI-Powered Learning",
      excerpt: t('blog.posts.parentGuide.excerpt') || "Practical tips for parents to maximize their child's learning outcomes with AI tutors and understand the daily reports.",
      date: "2024-12-05",
      readTime: "6 min read",
      author: "Anita Desai",
      category: "Parenting",
      image: "https://images.unsplash.com/photo-1503676260728-1c00da094a0b?auto=format&fit=crop&w=800&q=80"
    },
    {
      id: 4,
      title: t('blog.posts.examPrep.title') || "From Textbook to Exam: The 90-Day Strategy That Works",
      excerpt: t('blog.posts.examPrep.excerpt') || "How to use personalized learning timelines to prepare for board exams, competitive tests, and certifications.",
      date: "2024-11-28",
      readTime: "8 min read",
      author: "Mohammed Ali",
      category: "Exam Preparation",
      image: "https://images.unsplash.com/photo-1456513080510-7bf3a84b82f8?auto=format&fit=crop&w=800&q=80"
    }
  ];

  const blogSchema = {
    "@context": "https://schema.org",
    "@type": "Blog",
    name: "VidyaMitra Blog",
    url: "https://tutorai-flow.lovable.app/blog",
    blogPost: blogPosts.map((p) => ({
      "@type": "BlogPosting",
      headline: p.title,
      description: p.excerpt,
      datePublished: p.date,
      author: { "@type": "Person", name: p.author },
      image: p.image
    }))
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-accent/5">
      <SEOHead
        title="VidyaMitra Blog — AI Learning Insights & Study Strategies"
        description="Articles on AI-powered learning, educational psychology, parent guides, and exam preparation strategies."
        canonical="https://tutorai-flow.lovable.app/blog"
        schema={blogSchema}
      />
      <div className="container mx-auto px-4 py-8 max-w-6xl">
        <Button
          variant="ghost"
          onClick={() => navigate(-1)}
          className="mb-6 hover:bg-primary/10"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          {t('common.back') || 'Back'}
        </Button>

        <div className="mb-12 text-center">
          <h1 className="text-4xl md:text-5xl font-bold mb-4 text-primary">
            {t('blog.header.title') || 'LearnAI Blog'}
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            {t('blog.header.subtitle') || 'Insights on AI-powered learning, educational psychology, and student success strategies'}
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-8 mb-12">
          {blogPosts.map((post) => (
            <Card key={post.id} className="overflow-hidden hover:shadow-xl transition-all duration-300 cursor-pointer group">
              <div className="relative h-48 overflow-hidden">
                <img 
                  src={post.image} 
                  alt={post.title}
                  className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                />
                <Badge className="absolute top-4 left-4 bg-primary/90">
                  {post.category}
                </Badge>
              </div>
              <div className="p-6">
                <h2 className="text-xl font-bold mb-3 group-hover:text-primary transition-colors">
                  {post.title}
                </h2>
                <p className="text-muted-foreground mb-4 line-clamp-2">
                  {post.excerpt}
                </p>
                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                  <div className="flex items-center gap-1">
                    <Calendar className="h-4 w-4" />
                    <span>{new Date(post.date).toLocaleDateString()}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Clock className="h-4 w-4" />
                    <span>{post.readTime}</span>
                  </div>
                </div>
                <div className="mt-4 pt-4 border-t flex items-center gap-2">
                  <User className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm font-medium">{post.author}</span>
                </div>
              </div>
            </Card>
          ))}
        </div>

        <Card className="p-8 text-center bg-gradient-to-r from-primary/10 via-secondary/10 to-accent/10">
          <h2 className="text-2xl font-bold mb-4">
            {t('blog.newsletter.title') || 'Subscribe to Our Newsletter'}
          </h2>
          <p className="text-muted-foreground mb-6">
            {t('blog.newsletter.description') || 'Get weekly insights on effective learning strategies, AI education trends, and student success stories.'}
          </p>
          <div className="flex gap-2 max-w-md mx-auto">
            <input
              type="email"
              placeholder={t('blog.newsletter.placeholder') || "Your email address"}
              className="flex-1 px-4 py-2 rounded-md border bg-background"
            />
            <Button>
              {t('blog.newsletter.button') || 'Subscribe'}
            </Button>
          </div>
          <p className="text-xs text-muted-foreground mt-4">
            {t('blog.newsletter.privacy') || 'We respect your privacy. Unsubscribe anytime.'}
          </p>
        </Card>

        <Footer />
      </div>
    </div>
  );
}
