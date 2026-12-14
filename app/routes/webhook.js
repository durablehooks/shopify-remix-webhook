import { handle } from "../../handler.js";
export function action({ request }) {
  return handle(request);
}
export function loader() {
  return new Response(null, { status: 405 });
}
