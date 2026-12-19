import IncomingPage from "./incoming-requests";

// data here is loaded on the client after clerk + convex auth is ready,
// so this route can't be instant. opt out of the dev validation for it
export const instant = false;

export default function Page() {
  return <IncomingPage />;
}
