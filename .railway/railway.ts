import { defineRailway, github, postgres, preserve, project, service } from "railway/iac";

export default defineRailway(() => {
  const Postgres = postgres("Postgres", { region: "us-west2", volume: { alerts: { usage: { "100": {}, "80": {}, "95": {} } }, allowOnlineResize: true, backupSchedules: ["DAILY", "WEEKLY", "MONTHLY"], region: "us-west2", sizeMB: 5000 } });
  Postgres.deploy = { multiRegionConfig: { "us-west2": { numReplicas: 1 } } };
  Postgres.networking = { privateNetworkEndpoint: "postgres" };
  const backend = service("backend", {
    source: github("yoirchalks/cake_shop", { branch: "main", checkSuites: false, rootDirectory: "/backend" }),
    build: { buildEnvironment: "V3", builder: "RAILPACK", buildCommand: "npx prisma generate && npm run build", watchPatterns: ["/backend/**"] },
    preDeploy: "npx prisma migrate deploy",
    start: "npm start",
    healthcheck: "/api/health",
    replicas: { "us-west2": 1 },
    networking: { privateNetworkEndpoint: "cakeshop-7fce0c30" },
    env: { BREVO_API_KEY: preserve(), CLOUD_API_KEY: preserve(), CLOUD_API_SECRET: preserve(), CLOUD_NAME: preserve(), COOKIE_SAME_SITE: preserve(), COOKIE_SECURE: preserve(), CORS_ORIGIN: preserve(), DATABASE_URL: preserve(), DELIVERY_FEE_NIS: preserve(), JWT_EXPIRES_IN: preserve(), JWT_SECRET: preserve(), MAIL_FROM_EMAIL: preserve(), MAIL_FROM_NAME: "GreatCakes", NODE_ENV: preserve(), OLLAMA_API_KEY: preserve(), OLLAMA_URL: "https://tortile-inculcative-johnathan.ngrok-free.dev", OLLAMA_VISION_MODEL: "qwen3-vl:8b-instruct", PAYPAL_CLIENT_ID: preserve(), PAYPAL_CLIENT_SECRET: preserve(), PAYPAL_ENVIRONMENT: preserve(), PICKUP_ADDRESS_EN: "3 HaMor Street - Chazon Nachum Synagogue", PICKUP_ADDRESS_HE: "רחוב המור 3 - ביכ״נ חזון נחום", PUBLIC_API_URL: preserve(), REFRESH_TOKEN_TTL_DAYS: preserve(), STOREFRONT_URL: preserve() },
  });
  const frontend = service("frontend", {
    source: github("yoirchalks/cake_shop", { branch: "main", checkSuites: false, rootDirectory: "/frontend" }),
    build: { buildEnvironment: "V3", builder: "RAILPACK", watchPatterns: ["/frontend/**"] },
    replicas: { "us-west2": 1 },
    networking: { privateNetworkEndpoint: "cakeshop" },
    cdn: { enabled: true },
    env: { RAILPACK_SPA_OUTPUT_DIR: preserve() },
  });

  return project("cake_shop", {
    variables: { managed: true },
    resources: [backend, frontend, Postgres],
  });
});
