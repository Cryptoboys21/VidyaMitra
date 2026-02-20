import { motion } from "framer-motion";
import { Check, X } from "lucide-react";
import { useTranslation } from "@/hooks/useTranslation";

export const ComparisonTable = () => {
  const { t } = useTranslation();

  const rows = [
    { feature: "Teaches from YOUR textbook", content: false, generic: false, vm: true },
    { feature: "Prevents answer-copying", content: false, generic: false, vm: true },
    { feature: "Tracks if student actually learned", content: false, generic: false, vm: true },
    { feature: "Parent gets daily verified reports", content: false, generic: false, vm: true },
    { feature: "Institution gets digital twin", content: false, generic: false, vm: true },
    { feature: "Learning DNA behavioral profile", content: false, generic: false, vm: true },
  ];

  const Cell = ({ value }: { value: boolean }) =>
    value ? (
      <div className="flex justify-center">
        <div className="w-6 h-6 rounded-full bg-success/20 flex items-center justify-center">
          <Check className="h-3.5 w-3.5 text-success" />
        </div>
      </div>
    ) : (
      <div className="flex justify-center">
        <div className="w-6 h-6 rounded-full bg-muted flex items-center justify-center">
          <X className="h-3.5 w-3.5 text-muted-foreground" />
        </div>
      </div>
    );

  return (
    <section className="py-24">
      <div className="container mx-auto px-4">
        <div className="max-w-4xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <div className="text-center mb-12">
              <p className="section-heading mb-3">{t('featureShowcase.whyDifferent')}</p>
              <h2 className="text-3xl md:text-4xl font-bold">
                Content is Free. Accountability is the Moat.
              </h2>
            </div>

            <div className="card-clean overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="text-left p-4 font-medium text-muted-foreground w-[40%]">Capability</th>
                      <th className="text-center p-4 font-medium text-muted-foreground">Content Platforms</th>
                      <th className="text-center p-4 font-medium text-muted-foreground">Generic AI</th>
                      <th className="text-center p-4 font-medium text-primary bg-primary/5">VidyaMitra</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row, i) => (
                      <tr key={i} className="border-b border-border/50 last:border-0">
                        <td className="p-4 font-medium text-foreground">{row.feature}</td>
                        <td className="p-4"><Cell value={row.content} /></td>
                        <td className="p-4"><Cell value={row.generic} /></td>
                        <td className="p-4 bg-primary/5"><Cell value={row.vm} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};
