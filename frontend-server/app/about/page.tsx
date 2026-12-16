import { StoryPage } from "../../components/StoryPage";

export default function AboutPage() {
  return (
    <StoryPage
      title="About KRIYOMA"
      subtitle="Building the Future of Physical AI"
      lede="KRIYOMA is an initiative to bridge AI, hardware, and real-world intelligence — creating systems that can observe, analyze, and understand the physical world."
      aside={["Physical AI", "Edge Intelligence", "Multimodal AI", "Innovation"]}
      image="/page-about.jpg?v=3"
      imageAlt="A person on a mountain ridge at sunrise beside the KRIYOMA mark"
      action={{ href: "/vision", label: "Our Vision" }}
    />
  );
}
