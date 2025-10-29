import { useEffect, useRef, useState } from 'react';
import { Card } from "@/components/ui/card";

export const AnimatedStats = () => {
  const [isVisible, setIsVisible] = useState(false);
  const sectionRef = useRef<HTMLDivElement>(null);

  const stats = [
    { value: 15000, suffix: "+", label: "Students Learning Daily", duration: 2000 },
    { value: 92, suffix: "%", label: "Grade Improvement", duration: 1500 },
    { value: 28, suffix: "", label: "Specialized AI Tutors", duration: 1000 },
    { value: 50, suffix: "+", label: "Countries Reached", duration: 1500 }
  ];

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
        }
      },
      { threshold: 0.3 }
    );

    if (sectionRef.current) {
      observer.observe(sectionRef.current);
    }

    return () => observer.disconnect();
  }, []);

  return (
    <section ref={sectionRef} className="py-16 bg-muted/20">
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 max-w-6xl mx-auto">
          {stats.map((stat, idx) => (
            <CountUpStat 
              key={idx}
              value={stat.value}
              suffix={stat.suffix}
              label={stat.label}
              duration={stat.duration}
              isVisible={isVisible}
            />
          ))}
        </div>
      </div>
    </section>
  );
};

const CountUpStat = ({ value, suffix, label, duration, isVisible }: any) => {
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!isVisible) return;

    let start = 0;
    const increment = value / (duration / 16);
    
    const timer = setInterval(() => {
      start += increment;
      if (start >= value) {
        setCount(value);
        clearInterval(timer);
      } else {
        setCount(Math.floor(start));
      }
    }, 16);

    return () => clearInterval(timer);
  }, [isVisible, value, duration]);

  return (
    <Card className="p-6 text-center bg-card/80 backdrop-blur hover:shadow-lg transition-shadow">
      <p className="text-4xl md:text-5xl font-bold text-gradient bg-gradient-primary bg-clip-text text-transparent mb-2">
        {count.toLocaleString()}{suffix}
      </p>
      <p className="text-sm text-muted-foreground">{label}</p>
    </Card>
  );
};
