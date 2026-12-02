import React from "react";

// Renders a letter's Lexical rich text: paragraphs, bold/italic, links,
// headings, and "●" bullet lists with a hanging indent.

const IS_BOLD = 1;
const IS_ITALIC = 2;

interface LexNode {
  type: string;
  text?: string;
  format?: number | string;
  tag?: string;
  listType?: string;
  url?: string;
  fields?: { url?: string; newTab?: boolean };
  children?: LexNode[];
}

interface LetterBodyProps {
  content: unknown;
}

const renderChildren = (children?: LexNode[]) => children?.map((c, i) => renderNode(c, i));

const renderNode = (node: LexNode, key: number): React.ReactNode => {
  switch (node.type) {
    case "text": {
      const fmt = typeof node.format === "number" ? node.format : 0;
      let el: React.ReactNode = node.text ?? "";
      if (fmt & IS_ITALIC) el = <em>{el}</em>;
      if (fmt & IS_BOLD) el = <strong>{el}</strong>;
      return <React.Fragment key={key}>{el}</React.Fragment>;
    }
    case "linebreak":
      return <br key={key} />;
    case "link": {
      const newTab = node.fields?.newTab ?? true;
      return (
        <a
          key={key}
          href={node.fields?.url ?? node.url ?? "#"}
          {...(newTab ? { target: "_blank", rel: "noopener noreferrer" } : {})}
          className="underline hover:text-[#DC2626] transition"
        >
          {renderChildren(node.children)}
        </a>
      );
    }
    case "heading":
      return (
        <h2 key={key} className="font-bold text-xl mb-4">
          {renderChildren(node.children)}
        </h2>
      );
    case "list": {
      const Tag = node.listType === "number" ? "ol" : "ul";
      return (
        <Tag key={key} className="mb-6 space-y-3">
          {renderChildren(node.children)}
        </Tag>
      );
    }
    case "listitem":
      return (
        <li key={key} className="flex">
          <span className="w-6 shrink-0" aria-hidden="true">●</span>
          <span>{renderChildren(node.children)}</span>
        </li>
      );
    case "paragraph":
      if (!node.children?.length) return null;
      return (
        <p key={key} className="mb-6">
          {renderChildren(node.children)}
        </p>
      );
    default:
      return node.children ? <React.Fragment key={key}>{renderChildren(node.children)}</React.Fragment> : null;
  }
};

export const LetterBody: React.FC<LetterBodyProps> = ({ content }) => {
  const children = (content as { root?: { children?: LexNode[] } })?.root?.children;
  if (!children?.length) return null;
  return <div className="text-lg leading-relaxed">{children.map((n, i) => renderNode(n, i))}</div>;
};
