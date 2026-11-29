import { markdownToHtml } from '@/lib/markdown';

export default function Markdown({ children, className }: { children: string; className?: string }) {
  return <div className={className} dangerouslySetInnerHTML={{ __html: markdownToHtml(children) }} />;
}
