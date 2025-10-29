/**
 * Image Processing Utility
 * Fetches images from Supabase storage and converts to vision-compatible format
 */

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

interface VisionImageContent {
  type: 'image_url';
  image_url: {
    url: string;
  };
}

export async function processImageForVision(
  imageUrl: string | null,
  supabaseUrl: string,
  supabaseKey: string
): Promise<VisionImageContent | null> {
  if (!imageUrl) return null;

  try {
    const supabase = createClient(supabaseUrl, supabaseKey);
    
    // Extract bucket and path from URL
    let bucket = 'question-images';
    let path = imageUrl;
    
    // Handle full URLs
    if (imageUrl.includes('/storage/v1/object/')) {
      const urlParts = imageUrl.split('/storage/v1/object/public/');
      if (urlParts.length > 1) {
        const pathParts = urlParts[1].split('/');
        bucket = pathParts[0];
        path = pathParts.slice(1).join('/');
      }
    }

    console.log(`Processing image from bucket: ${bucket}, path: ${path}`);

    // Get signed URL (works for both public and private buckets)
    const { data: signedData, error: signedError } = await supabase.storage
      .from(bucket)
      .createSignedUrl(path, 300); // 5 min expiry

    if (signedError || !signedData?.signedUrl) {
      console.error('Failed to create signed URL:', signedError);
      return null;
    }

    // Fetch image as blob
    const imageResponse = await fetch(signedData.signedUrl);
    if (!imageResponse.ok) {
      console.error('Failed to fetch image:', imageResponse.status);
      return null;
    }

    const imageBlob = await imageResponse.blob();
    
    // Convert to base64
    const arrayBuffer = await imageBlob.arrayBuffer();
    const base64 = btoa(
      new Uint8Array(arrayBuffer).reduce((data, byte) => data + String.fromCharCode(byte), '')
    );

    // Determine mime type
    const mimeType = imageBlob.type || 'image/jpeg';

    console.log(`Image processed successfully: ${mimeType}, size: ${arrayBuffer.byteLength} bytes`);

    return {
      type: 'image_url',
      image_url: {
        url: `data:${mimeType};base64,${base64}`
      }
    };
  } catch (error) {
    console.error('Image processing error:', error);
    return null;
  }
}

export function createImageAwareUserContent(
  textContent: string,
  imageContent: VisionImageContent | null
): any {
  if (!imageContent) {
    return textContent;
  }

  return [
    { type: 'text', text: textContent },
    imageContent
  ];
}
