import { StoryPage } from "../../components/StoryPage";

export default function VisionPage() {
  return (
    <StoryPage
      title="KRIYOMA Vision"
      subtitle="Computer Vision & Visual Intelligence"
      lede="Turn visual data into meaningful insights with advanced computer vision and deep learning."
      checks={["Human and object detection", "Motion tracking and analytics", "OpenCV and YOLO"]}
      image="/page-vision.jpg?v=3"
      imageAlt="A camera lens and people marked by detection boxes"
      action={{ href: "/about", label: "Discover More" }}
    />
  );
}
