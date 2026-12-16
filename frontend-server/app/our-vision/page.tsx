import type { Metadata } from "next";
import Link from "next/link";
import { SiteFrame } from "../../components/SiteFrame";

export const metadata: Metadata = {
  title: "Our Vision — KRIYOMA",
  description: "KRIYOMA brings cameras, sensors, and sound into one system that can understand the physical world.",
};

const divisions = [
  {
    name: "Vision",
    href: "/vision",
    text: "Cameras stop being a live picture and start answering what is in the frame. People, objects, motion, and activity become events that the rest of the platform can use.",
  },
  {
    name: "Sensor",
    href: "/sensor",
    text: "Temperature, humidity, motion, distance, light, and movement each describe a place from one angle. Read together, they correct one another and show a change a single gauge would miss.",
  },
  {
    name: "Acoustic",
    href: "/acoustic",
    text: "Sound carries events a camera never sees. Live audio, frequency patterns, and unusual noise become another way to notice what is happening.",
  },
  {
    name: "Core",
    href: "/core",
    text: "Devices, events, storage, and APIs meet here. Vision, Sensor, and Acoustic can work on their own, then share one picture when a situation needs all of them.",
  },
];

export default function OurVisionPage() {
  return (
    <SiteFrame
      image="/page-home.jpg?v=4"
      imageAlt="Earth, a city skyline, and a digital face joined by a network of light"
    >
      <article className="essay">
        <p className="kicker">KRIYOMA</p>
        <h1>Our vision</h1>
        <p className="lede">
          What if a system did more than collect signals from the physical world, and actually understood them?
        </p>
        <p>
          Most software reasons about data that already lives in applications and databases. The physical world
          produces a different kind of information, every second: pictures, temperature, motion, sound, and the
          small changes in a place. KRIYOMA is the platform being built to bring those signals into one intelligent
          system.
        </p>

        <h2>What KRIYOMA is</h2>
        <p>
          KRIYOMA is a modular intelligence platform. It collects, processes, and interprets real-world data, then
          turns that reading into something a person can act on. The aim is one architecture, not a separate product
          for every camera, sensor, and microphone.
        </p>
        <ul>
          <li>Observe a place through cameras.</li>
          <li>Take live readings from many kinds of sensors.</li>
          <li>Listen for environmental sound and unusual patterns.</li>
          <li>Keep those streams moving together.</li>
          <li>Use machine learning to find events, patterns, and anomalies.</li>
          <li>Offer the result through APIs and a clear view of what the system saw.</li>
        </ul>

        <h2>Four parts, one platform</h2>
        {divisions.map((division) => (
          <section key={division.name}>
            <h3>
              <Link href={division.href}>KRIYOMA {division.name}</Link>
            </h3>
            <p>{division.text}</p>
          </section>
        ))}

        <h2>Where the work sits</h2>
        <p>
          The platform is being built from both sides: the machines in the room, and the software that makes sense of
          them. Small computers, cameras, microcontrollers, and microphones sit next to Python, Node.js, OpenCV, and
          a stream of events stored so they can be searched later. Detection, tracking, signal processing, and
          anomaly finding stay as separate modules, so one of them can improve without waiting for the others.
        </p>

        <h2>How it is built</h2>
        <p>
          The work moves in working steps, not as one finished system on day one. First a foundation that can accept
          devices and events. Then sight. Then sensor readings. Then sound. Then a shared path so those signals can
          meet, and a place to watch devices, events, and what the system decided. Each step should be something that
          can be run, measured, and improved.
        </p>

        <h2>The larger aim</h2>
        <p>
          KRIYOMA is not only a smarter camera, and it is not only a box of sensors. The useful moment is when
          different kinds of evidence describe the same event. A camera sees a person. A motion sensor feels the
          movement. A microphone catches a sound that does not belong. Together they say more than any one of them
          could say alone, and the platform can raise one clear alert from that combined reading.
        </p>
        <p>
          From there the same idea reaches further: intelligence that runs closer to the device, and systems that
          can reason across picture, measurement, and sound at once.
        </p>
        <p className="close">
          KRIYOMA is the work of building systems that do not only process information. They understand what is
          happening around them.
        </p>
      </article>
    </SiteFrame>
  );
}
