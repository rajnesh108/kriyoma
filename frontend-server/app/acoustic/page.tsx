import { StoryPage } from "../../components/StoryPage";

export default function AcousticPage() {
  return (
    <StoryPage
      title="KRIYOMA Acoustic"
      subtitle="Sound Intelligence & Analytics"
      lede="Listen, analyze and detect with intelligent audio processing."
      checks={["Real-time audio analysis", "FFT and STFT processing", "Sound classification and anomaly detection"]}
      image="/page-acoustic.jpg?v=3"
      imageAlt="A studio microphone in front of a blue sound wave"
      action={{ href: "/about", label: "Discover More" }}
    />
  );
}
