/**
 * The files a paste carries, or none when the paste means text. Same rule as
 * Element's composer: Office puts a bitmap of copied text next to its RTF, and
 * that paste means the text. text/plain is no signal — a file copied from a file
 * manager carries its name as text/plain.
 */
export const pastedFiles = (clipboard: DataTransfer | null): File[] =>
  clipboard && !Array.from(clipboard.types).includes('text/rtf') ? Array.from(clipboard.files) : [];
