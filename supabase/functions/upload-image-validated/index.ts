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

    // Authenticate user
    const authHeader = req.headers.get('authorization')!;
    const { data: { user }, error: authError } = await supabase.auth.getUser(
      authHeader.replace('Bearer ', '')
    );

    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Parse multipart form data
    const formData = await req.formData();
    const file = formData.get('file') as File;
    
    if (!file) {
      return new Response(
        JSON.stringify({ error: 'No file provided' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const fileSize = file.size;
    const fileName = file.name;
    
    console.log(`Upload request: user=${user.id}, file=${fileName}, size=${fileSize}`);

    // Validate file type (images only)
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'];
    if (!allowedTypes.includes(file.type)) {
      return new Response(
        JSON.stringify({ 
          error: 'Invalid file type. Only images (JPEG, PNG, WEBP, GIF) are allowed.' 
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Server-side size validation (5MB max per file)
    const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
    if (fileSize > MAX_FILE_SIZE) {
      return new Response(
        JSON.stringify({ 
          error: 'File too large. Maximum size is 5MB.' 
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Check and reserve storage space atomically
    const { data: quotaCheck, error: quotaError } = await supabase
      .rpc('reserve_storage_space', {
        p_user_id: user.id,
        p_file_size: fileSize,
        p_file_name: fileName
      });

    if (quotaError) {
      console.error('Quota check error:', quotaError);
      return new Response(
        JSON.stringify({ error: 'Failed to check storage quota' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (!quotaCheck || quotaCheck.length === 0) {
      return new Response(
        JSON.stringify({ error: 'Invalid quota check response' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const quota = quotaCheck[0];

    if (!quota.allowed) {
      console.log(`Upload denied: ${quota.error_message}`);
      return new Response(
        JSON.stringify({ 
          error: quota.error_message,
          quota: {
            used: quota.bytes_used,
            limit: quota.bytes_limit,
            remaining: quota.bytes_remaining,
            filesUsed: quota.file_count,
            filesLimit: quota.file_count_limit
          }
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Generate unique file path
    const timestamp = Date.now();
    const fileExt = fileName.split('.').pop();
    const filePath = `${user.id}/${timestamp}-${crypto.randomUUID()}.${fileExt}`;

    // Upload file to storage
    const fileArrayBuffer = await file.arrayBuffer();
    const { data: uploadData, error: uploadError } = await supabase
      .storage
      .from('question-images')
      .upload(filePath, fileArrayBuffer, {
        contentType: file.type,
        upsert: false
      });

    if (uploadError) {
      console.error('Upload error:', uploadError);
      
      // Release reserved storage space since upload failed
      await supabase.rpc('release_storage_space', {
        p_user_id: user.id,
        p_file_size: fileSize
      });

      return new Response(
        JSON.stringify({ error: `Upload failed: ${uploadError.message}` }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get signed URL (bucket is private)
    const { data: urlData } = await supabase
      .storage
      .from('question-images')
      .createSignedUrl(filePath, 3600);

    console.log(`Upload successful: ${filePath}, quota used: ${quota.bytes_used}/${quota.bytes_limit}`);

    return new Response(
      JSON.stringify({
        success: true,
        url: urlData?.signedUrl || filePath,
        path: filePath,
        quota: {
          used: quota.bytes_used,
          limit: quota.bytes_limit,
          remaining: quota.bytes_remaining,
          filesUsed: quota.file_count,
          filesLimit: quota.file_count_limit
        }
      }),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );

  } catch (error) {
    console.error('Error in upload-image-validated:', error);
    return new Response(
      JSON.stringify({ 
        error: error instanceof Error ? error.message : 'Upload failed' 
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});
