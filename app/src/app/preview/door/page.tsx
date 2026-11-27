import { DoorExperience } from "@/components/scenes/door/door-experience";

export const metadata = { title: "The door · Wicket" };

export default function DoorPreview() {
  return <DoorExperience recipient={{ name: "R. Halloway", title: "Founder, Halloway & Co." }} />;
}
