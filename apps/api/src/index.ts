import http from "node:http";
import { logger } from "@repo/logger";

import app from "./server";
import { env } from "./env";

const PORT = env.PORT ? Number(env.PORT) : 8000;

const server = http.createServer(app);

server.listen(PORT, () => {
  logger.info(`HTTP server is running on PORT ${PORT}`);
});
