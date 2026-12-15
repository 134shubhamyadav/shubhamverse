export const RESUME_PDF_PATH = "/Shubham_Yadav_Resume.pdf";
export const RESUME_DOWNLOAD_FILENAME = "Shubham_Yadav_Resume.pdf";

/**
 * Triggers a direct browser download of Shubham Yadav's official resume PDF.
 */
export function downloadResumePdf(): boolean {
  try {
    const link = document.createElement("a");
    link.href = RESUME_PDF_PATH;
    link.download = RESUME_DOWNLOAD_FILENAME;
    link.rel = "noopener noreferrer";
    document.body.appendChild(link);
    link.click();
    link.remove();
    return true;
  } catch {
    return false;
  }
}
