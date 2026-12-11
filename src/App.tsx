import { Analytics } from "@vercel/analytics/react";
import { MagpieDodgeGame } from "./components/MagpieDodgeGame";

export function App() {
  return (
    <>
      <MagpieDodgeGame />
      <Analytics />
    </>
  );
}

export default App;
