import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    console.log('Starting orphaned image cleanup...');

    // Get all files from question-images bucket
    const { data: files, error: listError } = await supabase.storage
      .from('question-images')
      .list();

    if (listError) {
      console.error('Error listing files:', listError);
      throw listError;
    }

    console.log(`Found ${files?.length || 0} files in question-images bucket`);

    if (!files || files.length === 0) {
      return new Response(
        JSON.stringify({ message: 'No files to process', deleted: 0 }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get all teaching sessions with messages containing image URLs
    const { data: sessions, error: sessionsError } = await supabase
      .from('teaching_sessions')
      .select('messages')
      .not('messages', 'is', null);

    if (sessionsError) {
      console.error('Error fetching sessions:', sessionsError);
      throw sessionsError;
    }

    // Extract all referenced image URLs
    const referencedImages = new Set<string>();
    sessions?.forEach((session: any) => {
      const messages = session.messages as any[];
      messages?.forEach((msg: any) => {
        if (msg.imageUrl) {
          // Extract filename from URL
          const filename = msg.imageUrl.split('/').pop();
          if (filename) {
            referencedImages.add(filename);
          }
        }
      });
    });

    console.log(`Found ${referencedImages.size} referenced images`);

    // Delete orphaned files older than 7 days
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const filesToDelete: string[] = [];
    let deletedCount = 0;

    for (const file of files) {
      const fileCreatedAt = new Date(file.created_at);
      const isOrphaned = !referencedImages.has(file.name);
      const isOldEnough = fileCreatedAt < sevenDaysAgo;

      if (isOrphaned && isOldEnough) {
        console.log(`Deleting orphaned file: ${file.name} (created: ${fileCreatedAt.toISOString()})`);
        filesToDelete.push(file.name);
      }
    }

    // Delete files in batches
    if (filesToDelete.length > 0) {
      const { error: deleteError } = await supabase.storage
        .from('question-images')
        .remove(filesToDelete);

      if (deleteError) {
        console.error('Error deleting files:', deleteError);
      } else {
        deletedCount = filesToDelete.length;
        console.log(`Successfully deleted ${deletedCount} orphaned files`);
      }
    }

    return new Response(
      JSON.stringify({
        message: 'Cleanup completed',
        totalFiles: files.length,
        referencedImages: referencedImages.size,
        deletedFiles: deletedCount,
        deletedFilenames: filesToDelete
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Cleanup error:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
