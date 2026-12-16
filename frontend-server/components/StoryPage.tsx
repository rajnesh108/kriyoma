import Link from "next/link";
import { SiteFrame } from "./SiteFrame";

export function StoryPage({
  title,
  subtitle,
  lede,
  checks,
  aside,
  image,
  imageAlt,
  action,
}: {
  title: string;
  subtitle: string;
  lede: string;
  checks?: string[];
  aside?: string[];
  image: string;
  imageAlt: string;
  action: { href: string; label: string };
}) {
  return (
    <SiteFrame image={image} imageAlt={imageAlt}>
      <section className="split">
        <div className="split-copy">
          <h1>{title}</h1>
          <p className="tagline">{subtitle}</p>
          <p className="summary">{lede}</p>
          {checks ? (
            <ul className="checks">
              {checks.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          ) : null}
          <Link className="pill" href={action.href}>
            {action.label} <span aria-hidden="true">→</span>
          </Link>
        </div>
        {aside ? (
          <ul className="aside">
            {aside.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        ) : null}
      </section>
    </SiteFrame>
  );
}
