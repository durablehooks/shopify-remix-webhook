// Authenticate the original bytes before interpreting the signed payload.
import { createHmac, timingSafeEqual } from "node:crypto";
import { DatabaseSync as Database } from "node:sqlite";

export async function handle(request) {
  if (request.method !== "POST") return new Response(null, { status: 405 });
  const secret = process.env.SHOPIFY_CLIENT_SECRET;
  if (!secret) return new Response(null, { status: 503 });
  const body = Buffer.from(await request.arrayBuffer());
  let event;
  try {
    const digest = createHmac("sha256", secret).update(body).digest("base64");
    const expected = Buffer.from(digest);
    const actual = Buffer.from(
      request.headers.get("x-shopify-hmac-sha256") ?? "",
    );
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected))
      return new Response(null, { status: 401 });
    event = JSON.parse(body.toString("utf8"));
  } catch {
    return new Response(null, { status: 401 });
  }
  if (!event || typeof event !== "object")
    return new Response(null, { status: 400 });
  if (
    request.headers.get("x-shopify-topic") !== "orders/paid" ||
    event.financial_status !== "paid"
  )
    return new Response(null, { status: 204 });
  const id = event.admin_graphql_api_id;
  const value = event.name;
  if (typeof id !== "string" || !id || typeof value !== "string" || !value)
    return new Response(null, { status: 400 });

  // The unique business key makes concurrent retries safe in a single write.
  const db = new Database(process.env.DB_PATH || "local.sqlite");
  let created;
  try {
    db.exec(
      "CREATE TABLE IF NOT EXISTS fulfillment_queue (order_id TEXT PRIMARY KEY, order_name TEXT NOT NULL)",
    );
    created =
      db
        .prepare(
          "INSERT INTO fulfillment_queue (order_id, order_name) VALUES (?, ?) ON CONFLICT (order_id) DO NOTHING",
        )
        .run(id, value).changes === 1;
  } finally {
    db.close();
  }
  return new Response(null, { status: created ? 201 : 200 });
}
