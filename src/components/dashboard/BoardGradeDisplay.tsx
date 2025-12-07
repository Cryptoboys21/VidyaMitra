import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { GraduationCap, BookOpen, Globe, Info } from "lucide-react";
import { 
  isStateBoard, 
  getStateByBoardName, 
  getStateByName,
  getCurriculumDisplayName 
} from "@/lib/indianStatesBoards";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface BoardGradeDisplayProps {
  profile: any;
}

export default function BoardGradeDisplay({ profile }: BoardGradeDisplayProps) {
  // Determine if this is a state board and get relevant info
  const curriculumType = profile.curriculum_type || 'CBSE';
  const stateBoardCheck = isStateBoard(curriculumType);
  
  // Try to get state info from board name or from profile.state
  const stateInfo = getStateByBoardName(curriculumType) || 
                    (profile.state ? getStateByName(profile.state) : null);
  
  // Get display name with official abbreviation
  const displayName = getCurriculumDisplayName(curriculumType, profile.state);
  
  // Get official abbreviation for tooltip
  const officialName = stateInfo?.officialName;
  const boardAliases = stateInfo?.aliases?.join(', ');

  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-6 flex-wrap">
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
                <div className="flex items-center gap-1">
                  <p className="font-semibold">{curriculumType}</p>
                  {officialName && officialName !== curriculumType && (
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <span className="inline-flex items-center">
                            <Badge variant="outline" className="text-[10px] px-1 py-0 ml-1">
                              {officialName}
                            </Badge>
                          </span>
                        </TooltipTrigger>
                        <TooltipContent className="max-w-xs">
                          <p className="font-medium">{stateInfo?.boardName}</p>
                          <p className="text-xs text-muted-foreground">
                            Official: {officialName}
                          </p>
                          {boardAliases && (
                            <p className="text-xs text-muted-foreground">
                              Also known as: {boardAliases}
                            </p>
                          )}
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  )}
                </div>
                {/* Show state name for state boards */}
                {stateBoardCheck && profile.state && (
                  <p className="text-xs text-muted-foreground">
                    {profile.state}
                  </p>
                )}
                {/* Show state from board name if not explicitly set */}
                {stateBoardCheck && !profile.state && stateInfo && (
                  <p className="text-xs text-muted-foreground">
                    {stateInfo.name}
                  </p>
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
