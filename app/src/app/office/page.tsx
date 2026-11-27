import { Suspense } from "react";
import { OfficeApp } from "@/components/office/office-app";

export const metadata = { title: "Your office · Wicket" };

export default function OfficePage() {
  return (
    <Suspense>
      <OfficeApp />
    </Suspense>
  );
}
