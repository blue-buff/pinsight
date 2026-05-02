import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

type Props = {
  content: string;
  streaming?: boolean;
  error?: string;
};

export function StreamingMessage({ content, streaming, error }: Props) {
  if (error) {
    return (
      <div className="text-[13px] text-red-300/90">
        <ReactMarkdown remarkPlugins={[remarkGfm]}>{content || "_(no response)_"}</ReactMarkdown>
        <div className="mt-1 text-red-300/70 text-[12px]">⚠ {error}</div>
      </div>
    );
  }
  if (!content && streaming) {
    return (
      <div className="flex gap-1 items-center h-5">
        <span className="w-1.5 h-1.5 rounded-full bg-white/60 animate-pulse [animation-delay:0ms]" />
        <span className="w-1.5 h-1.5 rounded-full bg-white/60 animate-pulse [animation-delay:200ms]" />
        <span className="w-1.5 h-1.5 rounded-full bg-white/60 animate-pulse [animation-delay:400ms]" />
      </div>
    );
  }
  return (
    <div className={`md text-[14px] text-white/90 ${streaming ? "caret" : ""}`}>
      <ReactMarkdown remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown>
    </div>
  );
}
