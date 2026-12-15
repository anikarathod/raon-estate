import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import Image from "next/image";

function safeImage(src: unknown): string | null {
  if (typeof src !== "string") return null;
  try { const url = new URL(src); return url.protocol === "https:" && !url.username && !url.password ? url.href : null; } catch { return null; }
}
export default function BlogContent({ content }: { content: string }) {
  return <div className="min-w-0 space-y-4 break-words text-base leading-relaxed text-[#1D1945]"><Markdown remarkPlugins={[remarkGfm]} skipHtml components={{
    h1: ({children}) => <h2 className="mt-8 font-serif text-3xl font-semibold">{children}</h2>,
    h2: ({children}) => <h2 className="mt-8 font-serif text-2xl font-semibold">{children}</h2>,
    h3: ({children}) => <h3 className="mt-6 font-serif text-xl font-semibold">{children}</h3>,
    ul: ({children}) => <ul className="list-disc space-y-2 pl-6">{children}</ul>,
    ol: ({children}) => <ol className="list-decimal space-y-2 pl-6">{children}</ol>,
    a: ({href,children}) => <a href={href} className="text-[#087D23] underline">{children}</a>,
    blockquote: ({children}) => <blockquote className="border-l-4 border-[#087D23] bg-[#F7F4ED] p-4 italic">{children}</blockquote>,
    table: ({children}) => <div className="overflow-x-auto"><table className="w-full border-collapse text-sm">{children}</table></div>,
    th: ({children}) => <th className="border p-3 text-left">{children}</th>,
    td: ({children}) => <td className="border p-3">{children}</td>,
    img: ({src,alt}) => { const url = safeImage(src); return url ? <span className="relative my-4 block aspect-video w-full overflow-hidden rounded-xl bg-[#F7F4ED]"><Image src={url} alt={alt ?? ""} fill unoptimized sizes="(max-width:768px) 100vw, 900px" className="object-contain"/></span> : null; },
  }}>{content}</Markdown></div>;
}
