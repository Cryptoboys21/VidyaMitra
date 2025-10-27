import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { GraduationCap, BookOpen, Globe } from "lucide-react";

interface BoardGradeDisplayProps {
  profile: any;
}

export default function BoardGradeDisplay({ profile }: BoardGradeDisplayProps) {
  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2">
              <GraduationCap className="w-4 h-4 text-primary" />
              <div>
                <p className="text-xs text-muted-foreground">Class / Grade</p>
                <p className="font-semibold">Class {profile.grade}</p>
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-primary" />
              <div>
                <p className="text-xs text-muted-foreground">Board / Curriculum</p>
                <p className="font-semibold">{profile.curriculum_type || 'CBSE'}</p>
                {profile.state && profile.curriculum_type === 'State Board' && (
                  <p className="text-xs text-muted-foreground">({profile.state})</p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Globe className="w-4 h-4 text-primary" />
              <div>
                <p className="text-xs text-muted-foreground">Medium</p>
                <p className="font-semibold">{profile.medium || 'English'}</p>
              </div>
            </div>
          </div>

          <Badge variant="secondary" className="text-xs">
            {profile.grade <= 5 ? '🌱 Elementary' : 
             profile.grade <= 7 ? '📚 Middle School' :
             profile.grade <= 10 ? '🎯 High School' :
             '🎓 Senior Secondary'}
          </Badge>
        </div>
      </CardContent>
    </Card>
  );
}