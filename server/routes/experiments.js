import express from "express";
import { requireAuth } from "../auth/passport.js";
import {
  countsByStatus,
  createExperiment,
  deleteExperiment,
  getExperiment,
  listDatasets,
  listExperiments,
  updateExperiment,
} from "../db/experiments.js";
import { deleteRunsForExperiment, relabelRunsForExperiment } from "../db/runs.js";
import {
  boundedInt,
  EXPERIMENT_STATUSES,
  validateExperiment,
  ValidationError,
} from "../validate.js";

const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 100;

const router = express.Router();

router.use(requireAuth);

router.get("/", async (req, res, next) => {
  try {
    const status = typeof req.query.status === "string" ? req.query.status : "";

    if (status && !EXPERIMENT_STATUSES.includes(status)) {
      throw new ValidationError("Unknown status filter");
    }

    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
    const dataset =
      typeof req.query.dataset === "string" ? req.query.dataset.trim().slice(0, 120) : "";
    const limit =
      boundedInt(req.query.limit, DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE) || DEFAULT_PAGE_SIZE;
    const skip = boundedInt(req.query.skip, 0, 1000000);

    const userId = req.user._id.toString();

    const [{ items, total }, counts] = await Promise.all([
      listExperiments(userId, { status, search, dataset, limit, skip }),
      countsByStatus(userId, { search, dataset }),
    ]);

    res.json({ items, total, counts, limit, skip });
  } catch (error) {
    next(error);
  }
});

// Declared before "/:id", or the id route swallows the word "datasets".
router.get("/datasets", async (req, res, next) => {
  try {
    res.json({ items: await listDatasets(req.user._id.toString()) });
  } catch (error) {
    next(error);
  }
});

router.post("/", async (req, res, next) => {
  try {
    const fields = validateExperiment(req.body);
    const created = await createExperiment(req.user._id.toString(), fields);

    res.status(201).json(created);
  } catch (error) {
    next(error);
  }
});

router.get("/:id", async (req, res, next) => {
  try {
    const experiment = await getExperiment(req.user._id.toString(), req.params.id);

    if (!experiment) {
      res.status(404).json({ error: "Experiment not found" });
      return;
    }

    res.json(experiment);
  } catch (error) {
    next(error);
  }
});

router.put("/:id", async (req, res, next) => {
  try {
    const fields = validateExperiment(req.body, { partial: true });
    const updated = await updateExperiment(
      req.user._id.toString(),
      req.params.id,
      fields
    );

    if (!updated) {
      res.status(404).json({ error: "Experiment not found" });
      return;
    }

    // Runs cache this title. Renaming without this leaves every run on the
    // experiment showing the old name, which is the drift the reference was
    // added to remove.
    if (fields.title !== undefined) {
      await relabelRunsForExperiment(
        req.user._id.toString(),
        req.params.id,
        updated.title
      );
    }

    res.json(updated);
  } catch (error) {
    next(error);
  }
});

router.delete("/:id", async (req, res, next) => {
  try {
    const userId = req.user._id.toString();
    /* Code Review (Ken): 
    Suggest to use MongoDB transaction when deleting an experiment and its associated runs. 
    Since these operations are performed separately, if deleting the runs fails after the experiment has already been deleted, 
    orphaned run records could remain in the database. */
    const removed = await deleteExperiment(userId, req.params.id);

    if (!removed) {
      res.status(404).json({ error: "Experiment not found" });
      return;
    }

    // Ownership is proven by the delete above having matched, so the runs go
    // only after the experiment is confirmed gone. A run whose experiment no
    // longer exists is the orphan this reference exists to prevent, so it
    // cannot be left behind.
    await deleteRunsForExperiment(userId, req.params.id);

    res.status(204).end();
  } catch (error) {
    next(error);
  }
});

export default router;
