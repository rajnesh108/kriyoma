import { StoryPage } from "../../components/StoryPage";

export default function CorePage() {
  return (
    <StoryPage
      title="KRIYOMA Core"
      subtitle="Intelligence Infrastructure"
      lede="Power your intelligent systems with a scalable and reliable platform."
      checks={["Device and data ingestion", "Event processing and orchestration", "APIs, storage and monitoring"]}
      image="/page-core.jpg?v=3"
      imageAlt="A glowing platform with the K mark, connected to devices and cloud services"
      action={{ href: "/about", label: "Discover More" }}
    />
  );
}
