import DOMPurify from "dompurify";
import darkCss from "github-markdown-css/github-markdown-dark.css?inline";
import lightCss from "github-markdown-css/github-markdown-light.css?inline";
import { marked } from "marked";
import { useEffect, useMemo, useRef } from "react";

let mermaidId = 0;

interface MarkdownPreviewProps {
  markdown: string;
  isDarkTheme: boolean;
}

export function MarkdownPreview({ markdown, isDarkTheme }: MarkdownPreviewProps) {
  const ref = useRef<HTMLDivElement>(null);
  const html = useMemo(
    () => DOMPurify.sanitize(marked.parse(markdown, { async: false })),
    [markdown]
  );

  useEffect(() => {
    const container = ref.current;
    if (!container) return;
    container.innerHTML = html;

    const blocks = Array.from(container.querySelectorAll("code.language-mermaid"));
    if (!blocks.length) return;

    let cancelled = false;
    import("mermaid").then(async ({ default: mermaid }) => {
      mermaid.initialize({
        startOnLoad: false,
        securityLevel: "strict",
        theme: isDarkTheme ? "dark" : "default",
        suppressErrorRendering: true,
      });
      for (const block of blocks) {
        if (cancelled) return;
        const diagram = document.createElement("div");
        try {
          const { svg } = await mermaid.render(`mermaid-${mermaidId++}`, block.textContent ?? "");
          diagram.innerHTML = svg;
        } catch (error) {
          diagram.className = "text-red-600";
          diagram.textContent = `Mermaid error: ${error instanceof Error ? error.message : String(error)}`;
        }
        if (!cancelled) block.parentElement?.replaceWith(diagram);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [html, isDarkTheme]);

  return (
    <>
      <style>{isDarkTheme ? darkCss : lightCss}</style>
      <div ref={ref} className="markdown-body !bg-transparent" />
    </>
  );
}
