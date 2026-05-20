import { useNavigate } from "react-router-dom";
import { ArrowLeft, Mail, MessageSquare, Phone, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Footer } from "@/components/shared/Footer";
import { useTranslation } from "@/hooks/useTranslation";
import { supabase } from "@/integrations/supabase/client";
import { useState } from "react";
import { z } from "zod";
import SEOHead from "@/components/shared/SEOHead";

const contactSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(100, "Name must be less than 100 characters"),
  email: z.string().trim().email("Invalid email address").max(255, "Email must be less than 255 characters"),
  subject: z.string().trim().min(1, "Subject is required").max(200, "Subject must be less than 200 characters"),
  message: z.string().trim().min(10, "Message must be at least 10 characters").max(2000, "Message must be less than 2000 characters")
});

export default function Contact() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { t } = useTranslation();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    subject: "",
    message: ""
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const validatedData = contactSchema.parse(formData);
      
      // Submit to backend
      const { data, error } = await supabase.functions.invoke('submit-contact-form', {
        body: validatedData
      });

      if (error) {
        console.error('Contact form submission error:', error);
        
        if (error.message?.includes('429')) {
          throw new Error('Too many submissions. Please wait a moment and try again.');
        } else if (error.message?.includes('network')) {
          throw new Error('Network error. Please check your connection and try again.');
        } else {
          throw new Error('Failed to submit form. Please try again or email us directly at support@vidyamitra.com');
        }
      }
      
      toast({
        title: t('contact.form.success.title') || "Message sent successfully!",
        description: t('contact.form.success.description') || "We'll get back to you within 24 hours.",
      });
      
      setFormData({ name: "", email: "", subject: "", message: "" });
    } catch (error) {
      if (error instanceof z.ZodError) {
        toast({
          title: t('contact.form.error.validation') || "Validation Error",
          description: error.errors[0].message,
          variant: "destructive",
        });
      } else {
        toast({
          title: t('contact.form.error.title') || "Failed to send message",
          description: error instanceof Error ? error.message : (t('contact.form.error.description') || "Please try again or email us directly."),
          variant: "destructive",
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-accent/5">
      <SEOHead
        title="Contact VidyaMitra — Support & Partnerships"
        description="Get in touch with VidyaMitra for support, partnership inquiries, or institutional onboarding."
        canonical="https://tutorai-flow.lovable.app/contact"
      />
      <div className="container mx-auto px-4 py-8 max-w-5xl">
        <Button
          variant="ghost"
          onClick={() => navigate(-1)}
          className="mb-6 hover:bg-primary/10"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          {t('common.back') || 'Back'}
        </Button>

        <div className="grid md:grid-cols-2 gap-8">
          <div>
            <h1 className="text-4xl font-bold mb-4 text-primary">
              {t('contact.header.title') || 'Get In Touch'}
            </h1>
            <p className="text-lg text-muted-foreground mb-8">
              {t('contact.header.subtitle') || 'Have questions? We\'re here to help. Reach out to us and we\'ll respond as soon as possible.'}
            </p>

            <div className="space-y-6">
              <Card className="p-6 hover:shadow-lg transition-shadow">
                <div className="flex items-start gap-4">
                  <div className="p-3 bg-primary/10 rounded-lg">
                    <Mail className="h-6 w-6 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-semibold mb-1">
                      {t('contact.methods.email.title') || 'Email Us'}
                    </h3>
                    <p className="text-sm text-muted-foreground mb-2">
                      {t('contact.methods.email.description') || 'For general inquiries and support'}
                    </p>
                    <a href="mailto:support@vidyamitra.com" className="text-primary hover:underline">
                      support@vidyamitra.com
                    </a>
                  </div>
                </div>
              </Card>

              <Card className="p-6 hover:shadow-lg transition-shadow">
                <div className="flex items-start gap-4">
                  <div className="p-3 bg-secondary/10 rounded-lg">
                    <MessageSquare className="h-6 w-6 text-secondary" />
                  </div>
                  <div>
                    <h3 className="font-semibold mb-1">
                      {t('contact.methods.chat.title') || 'Live Chat'}
                    </h3>
                    <p className="text-sm text-muted-foreground mb-2">
                      {t('contact.methods.chat.description') || 'Available 24/7 in the app'}
                    </p>
                    <p className="text-sm text-foreground/80">
                      {t('contact.methods.chat.info') || 'Sign in to access live support'}
                    </p>
                  </div>
                </div>
              </Card>

              <Card className="p-6 hover:shadow-lg transition-shadow">
                <div className="flex items-start gap-4">
                  <div className="p-3 bg-accent/10 rounded-lg">
                    <Phone className="h-6 w-6 text-accent" />
                  </div>
                  <div>
                    <h3 className="font-semibold mb-1">
                      {t('contact.methods.response.title') || 'Response Time'}
                    </h3>
                    <p className="text-sm text-muted-foreground mb-2">
                      {t('contact.methods.response.description') || 'We typically respond within'}
                    </p>
                    <p className="text-sm font-medium text-success">
                      {t('contact.methods.response.time') || '24 hours or less'}
                    </p>
                  </div>
                </div>
              </Card>
            </div>
          </div>

          <Card className="p-8">
            <h2 className="text-2xl font-bold mb-6">
              {t('contact.form.title') || 'Send us a message'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label htmlFor="name">{t('contact.form.name') || 'Your Name'}</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                  placeholder={t('contact.form.namePlaceholder') || "John Doe"}
                  maxLength={100}
                  required
                />
              </div>

              <div>
                <Label htmlFor="email">{t('contact.form.email') || 'Your Email'}</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                  placeholder={t('contact.form.emailPlaceholder') || "john@example.com"}
                  maxLength={255}
                  required
                />
              </div>

              <div>
                <Label htmlFor="subject">{t('contact.form.subject') || 'Subject'}</Label>
                <Input
                  id="subject"
                  value={formData.subject}
                  onChange={(e) => setFormData(prev => ({ ...prev, subject: e.target.value }))}
                  placeholder={t('contact.form.subjectPlaceholder') || "How can we help?"}
                  maxLength={200}
                  required
                />
              </div>

              <div>
                <Label htmlFor="message">{t('contact.form.message') || 'Message'}</Label>
                <Textarea
                  id="message"
                  value={formData.message}
                  onChange={(e) => setFormData(prev => ({ ...prev, message: e.target.value }))}
                  placeholder={t('contact.form.messagePlaceholder') || "Tell us more about your inquiry..."}
                  rows={6}
                  maxLength={2000}
                  required
                />
                <p className="text-xs text-muted-foreground mt-1">
                  {formData.message.length}/2000 {t('contact.form.characters') || 'characters'}
                </p>
              </div>

              <Button 
                type="submit" 
                className="w-full"
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  t('contact.form.sending') || 'Sending...'
                ) : (
                  <>
                    <Send className="mr-2 h-4 w-4" />
                    {t('contact.form.send') || 'Send Message'}
                  </>
                )}
              </Button>
            </form>
          </Card>
        </div>

        <Footer />
      </div>
    </div>
  );
}
