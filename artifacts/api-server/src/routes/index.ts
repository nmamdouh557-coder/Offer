import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import meRouter from "./me";
import brandsRouter from "./brands";
import offersRouter from "./offers";
import usersRouter from "./users";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(meRouter);
router.use(brandsRouter);
router.use(offersRouter);
router.use(usersRouter);

export default router;
