"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

const github = "https://github.com/rajnesh108/kriyoma";
const linkedin = "https://www.linkedin.com/in/rajnesh-thakur-0b5b9389/";

const links = [
  { href: "/", label: "Home" },
  { href: "/vision", label: "Vision" },
  { href: "/sensor", label: "Sensor" },
  { href: "/acoustic", label: "Acoustic" },
  { href: "/core", label: "Core" },
  { href: "/about", label: "About" },
];

export function SiteFrame({
  children,
  image,
  imageAlt,
}: {
  children: ReactNode;
  image?: string;
  imageAlt?: string;
}) {
  const path = usePathname();

  return (
    <div className="site">
      {image ? <img className="page-fill" src={image} alt={imageAlt ?? ""} /> : null}
      <header className="site-bar">
        <span className="brand">
          <span className="mark" aria-hidden="true">K</span>
          KRIYOMA
        </span>
        <nav>
          {links.map((link) => (
            <Link key={link.href} href={link.href} aria-current={path === link.href ? "page" : undefined}>
              {link.label}
            </Link>
          ))}
        </nav>
        <Link className="pill" href="/vision">
          Explore <span aria-hidden="true">→</span>
        </Link>
      </header>
      {children}
      <footer className="site-foot">
        <div>
          <span className="brand">
            <span className="mark" aria-hidden="true">K</span>
            KRIYOMA
          </span>
          <p>Intelligent Systems for the Physical World</p>
        </div>
        <nav>
          <a href={github}>GitHub</a>
          <a href={linkedin}>LinkedIn</a>
          <Link href="/contact">Contact</Link>
        </nav>
      </footer>
    </div>
  );
}
