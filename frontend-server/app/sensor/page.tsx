import { StoryPage } from "../../components/StoryPage";

export default function SensorPage() {
  return (
    <StoryPage
      title="KRIYOMA Sensor"
      subtitle="Sensor Analytics & Fusion"
      lede="Collect, analyze and fuse data from diverse sensors for deeper understanding."
      checks={["Temperature, humidity and motion sensors", "Real-time data processing", "Sensor fusion and anomaly detection"]}
      image="/page-sensor.jpg?v=3"
      imageAlt="A field sensor surrounded by temperature, humidity, and plant readings"
      action={{ href: "/about", label: "Discover More" }}
    />
  );
}
