// import http from "node:http";
// import { logger } from "@repo/logger";
// import { app as expressApplication } from "./server";

// import app from "./server";
// import { env } from "./env";

// export default expressApplication;
// const PORT = env.PORT ? Number(env.PORT) : 8000;

// const server = http.createServer(app);
// async function init() {
//   try {
//     const server = http.createServer(expressApplication);
//     const PORT: number = env.PORT ? +env.PORT : 8000;
//     server.listen(PORT, () => {
//       logger.info(`http server is running on PORT ${PORT}`);
//     });
//   } catch (err) {
//     logger.error(`Error creating http server`, { err });
//     process.exit(1);
//   }
// }

// init();

// server.listen(PORT, () => {
//   logger.info(`HTTP server is running on PORT ${PORT}`);
// });

import app from "./server";

export default app;
