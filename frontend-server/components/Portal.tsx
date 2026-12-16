import Link from "next/link";
import { SiteFrame } from "./SiteFrame";

const divisions = [
  {
    id: "vision",
    name: "Vision",
    short: "Computer Vision & Visual Intelligence",
    mark: "eye",
  },
  {
    id: "sensor",
    name: "Sensor",
    short: "Sensor Analytics & Fusion",
    mark: "wave",
  },
  {
    id: "acoustic",
    name: "Acoustic",
    short: "Sound Intelligence & Analytics",
    mark: "sound",
  },
  {
    id: "core",
    name: "Core",
    short: "Intelligence Infrastructure",
    mark: "chip",
  },
] as const;

export function Portal() {
  return (
    <SiteFrame
      image="/page-home.jpg?v=4"
      imageAlt="KRIYOMA connecting vision, sensors, sound, and machines across a city and a landscape"
    >
      <section className="hero-screen">
        <div className="stage">
          <div className="stage-copy">
            <h1>KRIYOMA</h1>
            <p className="tagline">
              <span>Observe. Analyze. Understand.</span>
            </p>
            <p className="summary">Building intelligent systems for the physical world.</p>
            <div className="actions">
              <Link className="pill" href="/our-vision">
                Explore Our Vision <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>
        </div>

        <div className="division-row" id="divisions">
          {divisions.map((division) => (
            <Link key={division.id} href={`/${division.id}`}>
              <Icon name={division.mark} />
              <strong>KRIYOMA {division.name}</strong>
              <span>{division.short}</span>
            </Link>
          ))}
        </div>
        <p className="hero-line">A Next-Generation Platform for Physical AI</p>
      </section>
    </SiteFrame>
  );
}

function Icon({ name }: { name: (typeof divisions)[number]["mark"] }) {
  if (name === "eye") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12z" />
        <circle cx="12" cy="12" r="2.5" />
      </svg>
    );
  }
  if (name === "wave") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 15c2 0 2-6 4-6s2 6 4 6 2-6 4-6 2 6 4 6" />
      </svg>
    );
  }
  if (name === "sound") {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 10v4M8 7v10M12 4v16M16 8v8M20 11v2" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="6" y="6" width="12" height="12" rx="2" />
      <path d="M9 3v3M15 3v3M9 18v3M15 18v3M3 9h3M3 15h3M18 9h3M18 15h3" />
    </svg>
  );
}
