import type { Metadata } from "next";
import { SiteFrame } from "../../components/SiteFrame";

const email = "rajnesh.thakur0409@gmail.com";
const linkedin = "https://www.linkedin.com/in/rajnesh-thakur-0b5b9389/";

export const metadata: Metadata = {
  title: "Contact — KRIYOMA",
  description: "Write to KRIYOMA by email or on LinkedIn.",
};

export default function ContactPage() {
  return (
    <SiteFrame
      image="/page-about.jpg?v=3"
      imageAlt="A person on a mountain ridge at sunrise beside the KRIYOMA mark"
    >
      <article className="essay">
        <p className="kicker">KRIYOMA</p>
        <h1>Contact</h1>
        <p className="lede">
          KRIYOMA is being built in the open. A short message is enough to start a conversation.
        </p>
        <p>
          Write if you want to talk about the platform, a camera or sensor you are connecting, or a way to
          work together. Questions about Vision, Sensor, Acoustic, and Core are welcome too.
        </p>
        <h2>Email</h2>
        <p>
          <a href={`mailto:${email}`}>{email}</a>
        </p>
        <h2>LinkedIn</h2>
        <p>
          <a href={linkedin}>linkedin.com/in/rajnesh-thakur-0b5b9389</a>
        </p>
        <p className="close">Send a message to either place. That is the best way to reach KRIYOMA.</p>
      </article>
    </SiteFrame>
  );
}
