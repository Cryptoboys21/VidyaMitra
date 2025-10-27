import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Users, UserPlus, MessageCircle, Trophy, BookOpen, X } from "lucide-react";
import { Label } from "@/components/ui/label";

interface CollaborativeFeaturesProps {
  profile: any;
}

interface StudyGroup {
  id: string;
  name: string;
  description: string;
  member_count: number;
  subject: string;
  is_member: boolean;
}

export default function CollaborativeFeatures({ profile }: CollaborativeFeaturesProps) {
  const [studyGroups, setStudyGroups] = useState<StudyGroup[]>([]);
  const [myGroups, setMyGroups] = useState<StudyGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateGroup, setShowCreateGroup] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [groupDescription, setGroupDescription] = useState('');
  const [groupSubject, setGroupSubject] = useState('');

  useEffect(() => {
    loadStudyGroups();
  }, [profile.id]);

  const loadStudyGroups = async () => {
    try {
      // This is a placeholder - you'd need to create study_groups table
      // For now, show UI structure
      setStudyGroups([
        {
          id: '1',
          name: 'JEE Math Prep 2025',
          description: 'Preparing for JEE Advanced Mathematics',
          member_count: 12,
          subject: 'Math',
          is_member: false
        },
        {
          id: '2',
          name: 'NEET Biology Study Circle',
          description: 'Daily practice and doubt clearing',
          member_count: 8,
          subject: 'Biology',
          is_member: false
        },
        {
          id: '3',
          name: 'Class 12 Physics Warriors',
          description: 'Board exam preparation group',
          member_count: 15,
          subject: 'Physics',
          is_member: true
        }
      ]);

      setMyGroups([
        {
          id: '3',
          name: 'Class 12 Physics Warriors',
          description: 'Board exam preparation group',
          member_count: 15,
          subject: 'Physics',
          is_member: true
        }
      ]);
    } catch (error) {
      console.error('Error loading study groups:', error);
      toast.error('Failed to load study groups');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateGroup = async () => {
    if (!groupName.trim() || !groupDescription.trim() || !groupSubject) {
      toast.error('Please fill in all fields');
      return;
    }

    try {
      toast.success('Study group created! (Feature coming soon)');
      setShowCreateGroup(false);
      setGroupName('');
      setGroupDescription('');
      setGroupSubject('');
    } catch (error: any) {
      console.error('Error creating group:', error);
      toast.error('Failed to create study group');
    }
  };

  const handleJoinGroup = async (groupId: string) => {
    try {
      toast.success('Joined study group! (Feature coming soon)');
      loadStudyGroups();
    } catch (error: any) {
      console.error('Error joining group:', error);
      toast.error('Failed to join study group');
    }
  };

  const handleLeaveGroup = async (groupId: string) => {
    try {
      toast.success('Left study group');
      loadStudyGroups();
    } catch (error: any) {
      console.error('Error leaving group:', error);
      toast.error('Failed to leave study group');
    }
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="p-6">
          <p className="text-center text-muted-foreground">Loading study groups...</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                Study Groups
              </CardTitle>
              <CardDescription>
                Collaborate with peers, share knowledge, and learn together
              </CardDescription>
            </div>
            <Button onClick={() => setShowCreateGroup(!showCreateGroup)}>
              <UserPlus className="h-4 w-4 mr-2" />
              Create Group
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {showCreateGroup && (
            <Card className="border-primary">
              <CardContent className="pt-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="font-semibold">Create New Study Group</h4>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowCreateGroup(false)}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
                <div className="space-y-3">
                  <div className="space-y-2">
                    <Label>Group Name</Label>
                    <Input
                      placeholder="e.g., JEE 2025 Math Squad"
                      value={groupName}
                      onChange={(e) => setGroupName(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Subject</Label>
                    <Input
                      placeholder="e.g., Mathematics"
                      value={groupSubject}
                      onChange={(e) => setGroupSubject(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Description</Label>
                    <Input
                      placeholder="What's this group about?"
                      value={groupDescription}
                      onChange={(e) => setGroupDescription(e.target.value)}
                    />
                  </div>
                  <Button onClick={handleCreateGroup} className="w-full">
                    Create Study Group
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* My Groups */}
          {myGroups.length > 0 && (
            <div className="space-y-3">
              <h4 className="font-semibold flex items-center gap-2">
                <BookOpen className="h-4 w-4" />
                My Study Groups
              </h4>
              <div className="grid gap-3">
                {myGroups.map((group) => (
                  <Card key={group.id} className="border-primary">
                    <CardContent className="pt-6">
                      <div className="flex items-start justify-between">
                        <div className="space-y-2 flex-1">
                          <div className="flex items-center gap-2">
                            <h4 className="font-semibold">{group.name}</h4>
                            <Badge>{group.subject}</Badge>
                          </div>
                          <p className="text-sm text-muted-foreground">
                            {group.description}
                          </p>
                          <div className="flex items-center gap-4 text-sm">
                            <span className="flex items-center gap-1">
                              <Users className="h-4 w-4" />
                              {group.member_count} members
                            </span>
                            <Button variant="ghost" size="sm">
                              <MessageCircle className="h-4 w-4 mr-2" />
                              Open Chat
                            </Button>
                          </div>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleLeaveGroup(group.id)}
                        >
                          Leave
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {/* Discover Groups */}
          <div className="space-y-3">
            <h4 className="font-semibold flex items-center gap-2">
              <Trophy className="h-4 w-4" />
              Discover Study Groups
            </h4>
            <div className="grid gap-3">
              {studyGroups
                .filter((g) => !g.is_member)
                .map((group) => (
                  <Card key={group.id}>
                    <CardContent className="pt-6">
                      <div className="flex items-start justify-between">
                        <div className="space-y-2 flex-1">
                          <div className="flex items-center gap-2">
                            <h4 className="font-semibold">{group.name}</h4>
                            <Badge variant="secondary">{group.subject}</Badge>
                          </div>
                          <p className="text-sm text-muted-foreground">
                            {group.description}
                          </p>
                          <div className="flex items-center gap-2 text-sm">
                            <Users className="h-4 w-4" />
                            <span>{group.member_count} members</span>
                          </div>
                        </div>
                        <Button
                          variant="default"
                          size="sm"
                          onClick={() => handleJoinGroup(group.id)}
                        >
                          Join
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
            </div>
          </div>

          {/* Feature Preview */}
          <Card className="border-primary bg-primary/5">
            <CardContent className="pt-6">
              <div className="space-y-2">
                <h4 className="font-semibold flex items-center gap-2">
                  🚀 Coming Soon
                </h4>
                <ul className="text-sm text-muted-foreground space-y-1 list-disc list-inside">
                  <li>Real-time group chat with peers</li>
                  <li>Share questions and solutions</li>
                  <li>Group practice sessions</li>
                  <li>Peer-to-peer doubt clearing</li>
                  <li>Leaderboards and group challenges</li>
                </ul>
              </div>
            </CardContent>
          </Card>
        </CardContent>
      </Card>
    </div>
  );
}
