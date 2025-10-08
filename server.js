const { createServer } = require("http");
const { parse } = require("url");
const next = require("next");

const dev = process.env.NODE_ENV !== "production";
const port = parseInt(process.env.PORT ?? "3000", 10);
const hostname = process.env.HOST ?? "0.0.0.0";

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

app
  .prepare()
  .then(() => {
    createServer((req, res) => {
      try {
        const parsedUrl = parse(req.url ?? "", true);
        handle(req, res, parsedUrl);
      } catch (error) {
        console.error("Unhandled request error", error);
        res.statusCode = 500;
        res.end("Internal server error");
      }
    }).listen(port, hostname, () => {
      console.log(`Datefinder listening on http://${hostname}:${port} (dev=${dev})`);
    });
  })
  .catch((error) => {
    console.error("Failed to start Next.js server", error);
    process.exit(1);
  });
