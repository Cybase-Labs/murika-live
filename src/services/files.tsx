/**
 * Upload a file for a profile.
 * @param file The file to upload.
 * @param profileId The profile ID to associate the file with.
 * @returns An object containing the uploaded file's ID.
 */
export async function uploadFile(file: File, profileId: string): Promise<{ fileId: string }> {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('profileId', profileId);

  const response = await fetch('/api/files/upload', {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) {
    throw new Error('Failed to upload file');
  }

  const data = await response.json();
  return { fileId: data.fileId };
}

/**
 * Delete a file by its ID.
 * @param fileId The ID of the file to delete.
 */
export async function deleteFile(fileId: string): Promise<void> {
  const response = await fetch(`/api/files/${fileId}`, {
    method: 'DELETE',
  });

  if (!response.ok) {
    throw new Error('Failed to delete file');
  }
}