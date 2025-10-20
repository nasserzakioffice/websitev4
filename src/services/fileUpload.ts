const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

export interface UploadResult {
  fileId: string;
  fileName: string;
  fileUrl: string;
  downloadUrl: string;
}

export async function uploadFileToGoogleDrive(
  file: File,
  folderId?: string
): Promise<UploadResult> {
  const reader = new FileReader();

  return new Promise((resolve, reject) => {
    reader.onload = async () => {
      try {
        const base64Content = (reader.result as string).split(',')[1];

        const response = await fetch(
          `${SUPABASE_URL}/functions/v1/google-drive-upload/upload`,
          {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              fileName: file.name,
              fileContent: base64Content,
              mimeType: file.type,
              folderId,
            }),
          }
        );

        if (!response.ok) {
          const error = await response.json();
          throw new Error(error.error || 'Upload failed');
        }

        const result = await response.json();
        resolve(result);
      } catch (error) {
        reject(error);
      }
    };

    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

export async function deleteFileFromGoogleDrive(fileId: string): Promise<void> {
  const response = await fetch(
    `${SUPABASE_URL}/functions/v1/google-drive-upload/delete`,
    {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ fileId }),
    }
  );

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Delete failed');
  }
}

export async function getDownloadUrl(fileId: string): Promise<string> {
  const response = await fetch(
    `${SUPABASE_URL}/functions/v1/google-drive-upload/download?fileId=${fileId}`,
    {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
      },
    }
  );

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error || 'Failed to get download URL');
  }

  const result = await response.json();
  return result.downloadUrl;
}
