// The HTTP entry point supplies a private rate-limiter header from the socket.
// A reverse proxy may supply X-Real-IP only when explicitly configured.
const http = require("node:http");
const net = require("node:net");
const next = require("next");
const dev = process.argv.includes("--dev");
const port = Number(process.env.PORT || 3000);
const hostname = process.env.HOSTNAME_BIND || "127.0.0.1";
const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();
app
  .prepare()
  .then(() => {
    const server = http.createServer((req, res) => {
      const proxyIp = req.headers["x-real-ip"];
      const ip =
        process.env.TRUST_PROXY === "true" &&
        typeof proxyIp === "string" &&
        net.isIP(proxyIp)
          ? proxyIp
          : req.socket.remoteAddress;
      req.headers["x-kutir-client-ip"] = ip || "shared";
      return handle(req, res);
    });
    server.on("upgrade", app.getUpgradeHandler());
    server.listen(port, hostname, () =>
      console.log("Kutirshilpo listening on http://" + hostname + ":" + port),
    );
  })
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
