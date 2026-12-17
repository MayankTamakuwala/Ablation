import express from "express";
import { requireAuth } from "../auth/passport.js";
import {
  catalogHasModel,
  countsByReproduced,
  createRun,
  deleteRun,
  getRun,
  listRuns,
  metricsByLearningRate,
  updateRun,
} from "../db/runs.js";
import { getExperiment } from "../db/experiments.js";
import { ValidationError } from "../validate.js";
import { parseRunQuery, validateRun } from "../validate-runs.js";

const router = express.Router();

router.use(requireAuth);

async function requireCatalogModel(baseModel) {
  if (baseModel !== undefined && !(await catalogHasModel(baseModel))) {
    throw new ValidationError("Base model must be chosen from the catalog");
  }
}

/**
 * Resolve the experiment a run claims to belong to, and stamp its title onto
 * the run.
 *
 * This is the whole point of the reference. The experiment is loaded scoped to
 * the signed in user, so an id that does not exist, or belongs to somebody
 * else, is rejected here rather than quietly stored. The label is taken from
 * the experiment that was just loaded, never from the request body, so the two
 * cannot disagree.
 */
async function attachExperiment(userId, fields) {
  if (fields.experimentId === undefined) {
    return;
  }

  const experiment = await getExperiment(userId, fields.experimentId);

  if (!experiment) {
    throw new ValidationError("Experiment must be one of your own experiments");
  }

  fields.experimentLabel = experiment.title;
}

router.get("/", async (req, res, next) => {
  try {
    const { sort, order, reproduced, search, experimentId, limit, skip } = parseRunQuery(
      req.query
    );
    const userId = req.user._id.toString();

    const [{ items, total }, counts] = await Promise.all([
      listRuns(userId, { reproduced, search, experimentId, sort, order, limit, skip }),
      countsByReproduced(userId, { search }),
    ]);

    res.json({ items, total, counts, sort, order, limit, skip });
  } catch (error) {
    next(error);
  }
});

router.post("/", async (req, res, next) => {
  try {
    const fields = validateRun(req.body);
    await requireCatalogModel(fields.baseModel);
    /* Code Review (Ken): 
    We can handling the possibility that an experiment is deleted between the ownership validation in attachExperiment() 
    and the creation of the run. Since these are separate database operations, 
    a concurrent deletion could leave a run referencing an experiment that no longer exists.
    */
    await attachExperiment(req.user._id.toString(), fields);

    const created = await createRun(req.user._id.toString(), fields);
    res.status(201).json(created);
  } catch (error) {
    next(error);
  }
});

/**
 * Summary for the chart view.
 *
 * Declared before "/:id", or the id route swallows the word "metrics" and
 * answers with a 404 for a run that was never asked for.
 */
router.get("/metrics", async (req, res, next) => {
  try {
    const { reproduced, search, experimentId } = parseRunQuery(req.query);

    res.json(
      await metricsByLearningRate(req.user._id.toString(), {
        reproduced,
        search,
        experimentId,
      })
    );
  } catch (error) {
    next(error);
  }
});

router.get("/:id", async (req, res, next) => {
  try {
    const run = await getRun(req.user._id.toString(), req.params.id);

    if (!run) {
      res.status(404).json({ error: "Run not found" });
      return;
    }

    res.json(run);
  } catch (error) {
    next(error);
  }
});

router.put("/:id", async (req, res, next) => {
  try {
    const fields = validateRun(req.body, { partial: true });
    await requireCatalogModel(fields.baseModel);
    await attachExperiment(req.user._id.toString(), fields);

    const updated = await updateRun(req.user._id.toString(), req.params.id, fields);

    if (!updated) {
      res.status(404).json({ error: "Run not found" });
      return;
    }

    res.json(updated);
  } catch (error) {
    next(error);
  }
});

router.delete("/:id", async (req, res, next) => {
  try {
    const removed = await deleteRun(req.user._id.toString(), req.params.id);

    if (!removed) {
      res.status(404).json({ error: "Run not found" });
      return;
    }

    res.status(204).end();
  } catch (error) {
    next(error);
  }
});

export default router;
