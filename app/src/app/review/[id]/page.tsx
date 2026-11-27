import { Suspense } from "react";
import { CaseFileView } from "@/components/office/case-file";

export const metadata = { title: "Case file · Wicket", robots: { index: false } };

async function Inner({ params }: { params: PageProps<"/review/[id]">["params"] }) {
  const { id } = await params;
  return <CaseFileView id={id} />;
}

export default function ReviewPage(props: PageProps<"/review/[id]">) {
  return (
    <Suspense>
      <Inner params={props.params} />
    </Suspense>
  );
}
