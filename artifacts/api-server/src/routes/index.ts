import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import policiesRouter from "./policies";
import workflowsRouter from "./workflows";
import workflowInstancesRouter from "./workflow-instances";
import campaignsRouter from "./campaigns";
import usersRouter from "./users";
import notificationsRouter from "./notifications";
import dashboardRouter from "./dashboard";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/auth", authRouter);
router.use("/policies", policiesRouter);
router.use("/workflow-instances", workflowInstancesRouter);
router.use("/workflows", workflowsRouter);
router.use("/campaigns", campaignsRouter);
router.use("/users", usersRouter);
router.use("/notifications", notificationsRouter);
router.use("/dashboard", dashboardRouter);

export default router;
