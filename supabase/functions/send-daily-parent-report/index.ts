import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.76.1";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { parentId, studentId } = await req.json();

    console.log(`Generating daily report for parent ${parentId} and student ${studentId}`);

    // Get parent details
    const { data: parent, error: parentError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', parentId)
      .single();

    if (parentError) throw parentError;

    // Get student details
    const { data: student, error: studentError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', studentId)
      .single();

    if (studentError) throw studentError;

    // Get today's progress
    const today = new Date().toISOString().split('T')[0];
    const { data: progress, error: progressError } = await supabase
      .from('student_progress')
      .select('*')
      .eq('student_id', studentId)
      .eq('date', today)
      .maybeSingle();

    // Get today's questions
    const { data: questions, error: questionsError } = await supabase
      .from('questions')
      .select('*')
      .eq('student_id', studentId)
      .gte('created_at', `${today}T00:00:00`)
      .order('created_at', { ascending: false });

    // Get today's practice sessions
    const { data: sessions, error: sessionsError } = await supabase
      .from('practice_sessions')
      .select('*')
      .eq('student_id', studentId)
      .gte('started_at', `${today}T00:00:00`)
      .order('started_at', { ascending: false });

    const emailBody = `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 20px; border-radius: 8px 8px 0 0; }
    .content { background: #f9f9f9; padding: 20px; border-radius: 0 0 8px 8px; }
    .stat-card { background: white; padding: 15px; margin: 10px 0; border-radius: 6px; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
    .stat-label { font-size: 14px; color: #666; }
    .stat-value { font-size: 24px; font-weight: bold; color: #667eea; }
    .question-item { background: white; padding: 12px; margin: 8px 0; border-left: 4px solid #667eea; border-radius: 4px; }
    .footer { text-align: center; margin-top: 20px; color: #666; font-size: 12px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h2>📚 Daily Learning Report</h2>
      <p>${student.full_name}'s Activity - ${new Date().toLocaleDateString()}</p>
    </div>
    <div class="content">
      <h3>Today's Summary</h3>
      
      <div class="stat-card">
        <div class="stat-label">Questions Asked</div>
        <div class="stat-value">${questions?.length || 0}</div>
      </div>
      
      <div class="stat-card">
        <div class="stat-label">Practice Sessions</div>
        <div class="stat-value">${sessions?.length || 0}</div>
      </div>
      
      <div class="stat-card">
        <div class="stat-label">Time Spent</div>
        <div class="stat-value">${progress?.time_spent_minutes || 0} minutes</div>
      </div>
      
      <div class="stat-card">
        <div class="stat-label">Hints Used</div>
        <div class="stat-value">${progress?.hints_used || 0}</div>
      </div>

      ${sessions && sessions.length > 0 ? `
        <h3>Practice Session Results</h3>
        ${sessions.map(session => `
          <div class="question-item">
            <strong>${session.subject}</strong> - ${session.exam_type || 'General'}<br>
            <span style="color: ${session.score >= (session.total_questions * 0.6) ? 'green' : 'orange'}">
              Score: ${session.score}/${session.total_questions} (${Math.round((session.score / session.total_questions) * 100)}%)
            </span>
          </div>
        `).join('')}
      ` : ''}

      ${questions && questions.length > 0 ? `
        <h3>Recent Questions</h3>
        ${questions.slice(0, 5).map(q => `
          <div class="question-item">
            <strong>${q.subject}</strong><br>
            ${q.question_text ? q.question_text.substring(0, 100) + '...' : 'Image question'}
            <br><small style="color: #999;">Hints used: ${q.hints_used}/3</small>
          </div>
        `).join('')}
      ` : '<p style="color: #666;">No questions asked today</p>'}

      <div class="footer">
        <p>This is an automated daily report from LearnAI</p>
        <p>Login to your dashboard for detailed insights</p>
      </div>
    </div>
  </div>
</body>
</html>
    `;

    // Prepare subjects covered
    const subjectsCovered = progress?.subjects 
      ? (progress.subjects as Array<{ subject: string; count: number }>)
      : [];

    // Prepare recent questions
    const recentQuestions = (questions || []).slice(0, 5).map((q: any) => ({
      question: q.question_text || 'Image question',
      subject: q.subject,
      time: new Date(q.created_at).toLocaleTimeString('en-IN', { 
        hour: '2-digit', 
        minute: '2-digit' 
      })
    }));

    // Prepare practice test results
    const practiceTests = (sessions || []).map((session: any) => ({
      subject: session.subject,
      score: session.score || 0,
      totalQuestions: session.total_questions || session.questions_count || 0
    }));

    // Analyze weak and strong topics
    const weakTopics: string[] = [];
    const strongTopics: string[] = [];
    
    practiceTests.forEach((test: any) => {
      const percentage = test.totalQuestions > 0 ? (test.score / test.totalQuestions) * 100 : 0;
      if (percentage < 60) {
        weakTopics.push(test.subject);
      } else if (percentage >= 80) {
        strongTopics.push(test.subject);
      }
    });

    // Send email using template
    const { error: emailError } = await supabase.functions.invoke('send-email', {
      body: {
        type: 'parent-daily-report',
        to: parent.email,
        userId: parentId,
        parentName: parent.full_name,
        studentName: student.full_name,
        date: today,
        questionsAsked: progress?.questions_asked || 0,
        timeSpentMinutes: progress?.time_spent_minutes || 0,
        hintsUsed: progress?.hints_used || 0,
        subjectsCovered,
        recentQuestions,
        practiceTests,
        weakTopics,
        strongTopics
      }
    });

    if (emailError) throw emailError;

    console.log(`Daily report sent to ${parent.email}`);

    return new Response(
      JSON.stringify({ success: true, message: 'Daily report sent successfully' }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    console.error('Error sending daily report:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
