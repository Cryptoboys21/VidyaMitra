interface PageHeroProps {
  badge: string;
  badgeIcon?: string;
  title: string;
  titleHighlight: string;
  subtitle: string;
  badgeColor?: string;
}

export const PageHero = ({ 
  badge, 
  badgeIcon, 
  title, 
  titleHighlight, 
  subtitle,
  badgeColor = "bg-primary/10 text-primary"
}: PageHeroProps) => {
  return (
    <div className="text-center max-w-3xl mx-auto mb-24 space-y-6">
      <div className="inline-block animate-fade-in">
        <span className={`px-4 py-2 rounded-full ${badgeColor} text-sm font-semibold font-display`}>
          {badgeIcon && `${badgeIcon} `}{badge}
        </span>
      </div>
      <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold font-display animate-fade-up">
        {title}{" "}
        <span className="text-gradient">{titleHighlight}</span>
      </h1>
      <p className="text-xl text-muted-foreground animate-fade-up leading-relaxed" style={{ animationDelay: '0.2s' }}>
        {subtitle}
      </p>
    </div>
  );
};
