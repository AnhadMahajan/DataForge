/**
 * Trigger a browser file download from raw string or Blob content.
 * @param {string|Blob} content
 * @param {string} filename
 * @param {string} mimeType
 */
export function triggerBlobDownload(content, filename, mimeType = 'text/plain;charset=utf-8') {
  const blob = content instanceof Blob ? content : new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
