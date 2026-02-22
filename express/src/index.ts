
import express from "express";
import routes from "./routes";
import { requestLogger } from "./middlewares/logger.middleware";
import { ErrorHandlerMiddleware } from "./middlewares/error.middleware";

const app = express();
app.use(express.json());
app.use(requestLogger);

app.use("/api", routes);

const errorHandler = ErrorHandlerMiddleware.getInstance();
app.use(errorHandler.handleError);
const PORT = 4000;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});