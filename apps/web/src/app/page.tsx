import { greeting } from "@/lib/greeting";

export default function Home() {
  return (
    <main>
      <h1>{greeting()}</h1>
    </main>
  );
}
