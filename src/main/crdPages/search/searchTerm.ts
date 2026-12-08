/** The server refuses a term longer than this many characters (code points) as invalid input. */
export const MAX_SEARCH_TERM_LENGTH = 128;

/** The term trimmed and cut to what the server accepts; empty when nothing remains. */
export const toSearchTerm = (term: string) => Array.from(term.trim()).slice(0, MAX_SEARCH_TERM_LENGTH).join('');
