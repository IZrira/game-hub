/**
 * Multi-line source text for the crawler page: Markdown bold (**x**) turned into <strong>,
 * stray ** and ==highlight== markers dropped, newlines kept as <br/>.
 * The app renders these marks as styles; left raw they read as junk to search engines.
 * `escape` is the page's HTML escaper, applied before any tag is added.
 */
export function richText(str, escape) {
  return escape(str)
    .replace(/\*\*([^*\n]+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*\*/g, '')
    .replace(/==([^=\n]+?)==/g, '$1')
    .replace(/\n/g, '<br/>');
}
