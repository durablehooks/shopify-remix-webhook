# Shopify webhooks with Remix

Queue paid orders for fulfillment. This template accepts `orders/paid` at `POST /webhook`, verifies the signature and writes one row per `order_id` to `fulfillment_queue`.

## Run the signed HTTP test

Use Node.js 26 and npm on macOS or Linux. Choose **Use this template** or clone the example.

```sh
git clone https://github.com/durablehooks/shopify-remix-webhook.git
cd shopify-remix-webhook
npm ci
npm test
```

After installation the test runs locally. No login, provider credentials, tunnel or deployment is needed. [test.js](test.js) starts the app with a temporary SQLite database on a free loopback port. It uses the pinned Durablehooks CLI (`dh dev --as shopify` and `dh trigger --dev`) to sign [fixture.json](fixture.json) with a disposable key.

| Request | Expected result |
| --- | --- |
| Body changed after signing | 401, rejected |
| First valid event | 201, row inserted |
| Repeat and fresh delivery of the same resource | 200, existing row preserved |

The test reads back the row, checks its values and removes the temporary state. To try a different payload, edit the synthetic fixture and the corresponding expectation in test.js, then rerun `npm test`.

## Adapt the handler

Start with [the route](app/routes/webhook.js) and [handler.js](handler.js). Configure `SHOPIFY_CLIENT_SECRET` as a server-side secret. Never commit the key. This resource route uses Remix v2. For new Shopify apps also see [React Router](https://shopify.dev/docs/api/shopify-app-react-router). The HMAC authenticates the body, so check the signed financial status in addition to the topic. This single-store example only queues work. Add store authorization and refund handling before fulfillment.

SQLite enforces uniqueness at insert time, including when two deliveries race. The app defaults to local.sqlite. Set DB_PATH for a persistent file or use shared storage across replicas and retain the unique constraint. If you add external work, enqueue it transactionally and make the consumer idempotent.

[Provider documentation](https://shopify.dev/docs/apps/build/webhooks/subscribe/https) · [Local webhook testing](https://durablehooks.com/docs/local-development) · [Durablehooks CLI](https://durablehooks.com/docs/cli) · [Apache 2.0](LICENSE)
