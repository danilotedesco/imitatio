/**
 * Saves a file through the browser's download. The object URL is kept for a
 * minute: large backups can take a while to be written, and Safari on iOS
 * reads the URL after the click returns.
 */
export function downloadBlob(name: string, blob: Blob) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60_000);
}

export function downloadText(name: string, type: string, content: string) {
  downloadBlob(name, new Blob([content], { type }));
}

export const today = () => new Date().toISOString().slice(0, 10);

export function formatMB(bytes: number) {
  const mb = bytes / 1048576;
  return mb < 0.1 && bytes > 0 ? '< 0.1 MB' : `${mb < 10 ? mb.toFixed(1) : Math.round(mb)} MB`;
}
