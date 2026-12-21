// У широкого акцидентного шрифта прописная буква занимает примерно 1 em.
// Ограничиваем кегль только там, где длинное слово не помещается в колонку.
export function HeadingText({ children }: { children: string }) {
  const longest = children.split(/[\s\-–—/]+/).reduce(
    (max, word) => Math.max(max, word.length), 0,
  );
  if (longest < 8) return children;

  return (
    <span className="block @container">
      <span
        className="block leading-[1.2] tracking-tight"
        style={{ fontSize: `clamp(14px, 92cqw / ${longest}, 1em)` }}
      >
        {children}
      </span>
    </span>
  );
}
