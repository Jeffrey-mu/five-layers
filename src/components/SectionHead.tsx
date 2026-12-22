import type { ReactNode } from "react";

type SectionHeadProps = {
  id?: string;
  index: string;
  en: string;
  title: ReactNode;
  lede?: ReactNode;
};

export function SectionHead({ id, index, en, title, lede }: SectionHeadProps) {
  return (
    <header className="sec-head reveal">
      <div className="sec-meta">
        <span className="sec-index">{index}</span>
        <span className="sec-rule" aria-hidden="true" />
        <span lang="en">{en}</span>
      </div>
      <div className="sec-main">
        <h2 className="sec-title" id={id}>
          {title}
        </h2>
        {lede && <p className="sec-lede">{lede}</p>}
      </div>
    </header>
  );
}
