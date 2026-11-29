import { DemoStatus } from "@/components/demo-status";
import { APP_NAME } from "@/lib/messages";

export default function Home() {
  return (
    <>
      <DemoStatus />
      <main className="px-page-margin py-7">
        <h1 className="font-serif text-display text-ink">{APP_NAME}</h1>
      </main>
    </>
  );
}
