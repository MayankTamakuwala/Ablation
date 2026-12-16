import { ObjectId } from "mongodb";
import { getCollection } from "./client.js";

const COLLECTION = "runs";

async function runs() {
  return getCollection(COLLECTION);
}

function buildFilter(userId, { reproduced = "", search = "", experimentId = "" }) {
  const filter = { userId };

  if (reproduced !== "") {
    filter.reproduced = reproduced;
  }

  if (experimentId) {
    filter.experimentId = new ObjectId(experimentId);
  }

  if (search) {
    const pattern = { $regex: escapeRegex(search), $options: "i" };
    filter.$or = [{ experimentLabel: pattern }, { baseModel: pattern }];
  }

  return filter;
}

export async function listRuns(
  userId,
  {
    reproduced = "",
    search = "",
    experimentId = "",
    sort = "createdAt",
    order = "desc",
    limit = 20,
    skip = 0,
  } = {}
) {
  const collection = await runs();
  const filter = buildFilter(userId, { reproduced, search, experimentId });
  const direction = order === "asc" ? 1 : -1;
  const [items, total] = await Promise.all([
    collection
      .find(filter)
      .sort({ [sort]: direction, _id: 1 })
      .skip(skip)
      .limit(limit)
      .toArray(),
    collection.countDocuments(filter),
  ]);

  return { items, total };
}

export async function countsByReproduced(userId, { search = "" } = {}) {
  const collection = await runs();
  const filter = buildFilter(userId, { search });

  const rows = await collection
    .aggregate([{ $match: filter }, { $group: { _id: "$reproduced", n: { $sum: 1 } } }])
    .toArray();

  const counts = { all: 0, reproduced: 0, notReproduced: 0 };

  rows.forEach((row) => {
    if (row._id === true) {
      counts.reproduced += row.n;
    } else {
      counts.notReproduced += row.n;
    }
    counts.all += row.n;
  });

  return counts;
}

/**
 * The most learning rates the chart will plot.
 *
 * Learning rate is a free number, so a project that never reuses a value would
 * otherwise produce one group per run. The cap keeps the response bounded and
 * the x axis readable; the route reports how many distinct rates there were, so
 * the view can say it is showing a subset rather than quietly dropping data.
 */
export const MAX_CHART_POINTS = 24;

/**
 * Accuracy and loss summarised per learning rate, for the chart view.
 *
 * Grouped on the server because the alternative is shipping every matching run
 * to the browser and reducing it there, which is the same page of data the
 * table already pages through for a reason. The spread is one population
 * standard deviation: min and max across a few hundred noisy runs is almost
 * always the full range of the metric, which draws a band that says nothing.
 */
export async function metricsByLearningRate(
  userId,
  { reproduced = "", search = "", experimentId = "" } = {}
) {
  const collection = await runs();
  const filter = buildFilter(userId, { reproduced, search, experimentId });

  const [result] = await collection
    .aggregate([
      { $match: filter },
      {
        $group: {
          _id: "$learningRate",
          runs: { $sum: 1 },
          reproducedRuns: { $sum: { $cond: ["$reproduced", 1, 0] } },
          accuracyMean: { $avg: "$accuracy" },
          accuracySd: { $stdDevPop: "$accuracy" },
          lossMean: { $avg: "$loss" },
          lossSd: { $stdDevPop: "$loss" },
        },
      },
      {
        $facet: {
          // Busiest rates win a place on the axis, then the survivors go back
          // into ascending order so the line is drawn left to right.
          points: [
            { $sort: { runs: -1, _id: 1 } },
            { $limit: MAX_CHART_POINTS },
            { $sort: { _id: 1 } },
          ],
          totals: [
            { $group: { _id: null, rates: { $sum: 1 }, runs: { $sum: "$runs" } } },
          ],
        },
      },
    ])
    .toArray();

  const totals = result.totals[0] || { rates: 0, runs: 0 };

  return {
    points: result.points.map(({ _id, ...rest }) => ({ learningRate: _id, ...rest })),
    rates: totals.rates,
    total: totals.runs,
  };
}

export async function getRun(userId, id) {
  if (!ObjectId.isValid(id)) {
    return null;
  }

  const collection = await runs();
  return collection.findOne({ _id: new ObjectId(id), userId });
}

export async function createRun(userId, fields) {
  const collection = await runs();
  const now = new Date();

  const document = {
    userId,
    // The reference, and the authority on which experiment this belongs to.
    experimentId: new ObjectId(fields.experimentId),
    // A copy of that experiment's title, kept in step by relabelRunsForExperiment
    // whenever the title changes. It exists so listing, searching and sorting
    // stay single collection reads instead of a join on every page.
    experimentLabel: fields.experimentLabel,
    baseModel: fields.baseModel,
    learningRate: fields.learningRate,
    batchSize: fields.batchSize,
    epochs: fields.epochs,
    seed: fields.seed,
    accuracy: fields.accuracy,
    loss: fields.loss,
    durationMinutes: fields.durationMinutes,
    reproduced: fields.reproduced === true,
    createdAt: now,
    updatedAt: now,
  };

  const result = await collection.insertOne(document);
  return { ...document, _id: result.insertedId };
}

export async function updateRun(userId, id, fields) {
  if (!ObjectId.isValid(id)) {
    return null;
  }

  const collection = await runs();

  return collection.findOneAndUpdate(
    { _id: new ObjectId(id), userId },
    // Aaryan: Heads up: createRun saves experimentId as an ObjectId, but here it's saved as the string from the form, so an edited run drops out of its experiment's filter, rename and delete. Wrapping it in new ObjectId() here would fix it.
    { $set: { ...fields, updatedAt: new Date() } },
    { returnDocument: "after" }
  );
}

export async function deleteRun(userId, id) {
  if (!ObjectId.isValid(id)) {
    return false;
  }

  const collection = await runs();
  const result = await collection.deleteOne({ _id: new ObjectId(id), userId });
  return result.deletedCount === 1;
}

/**
 * Keep every run's cached label in step with its experiment's title.
 *
 * Without this the denormalised copy is just the old free text problem wearing
 * a foreign key: rename an experiment and its runs keep advertising the name it
 * used to have.
 */
export async function relabelRunsForExperiment(userId, experimentId, label) {
  const collection = await runs();

  const result = await collection.updateMany(
    { userId, experimentId: new ObjectId(experimentId) },
    { $set: { experimentLabel: label, updatedAt: new Date() } }
  );

  return result.modifiedCount;
}

export async function countRunsForExperiment(userId, experimentId) {
  if (!ObjectId.isValid(experimentId)) {
    return 0;
  }

  const collection = await runs();
  return collection.countDocuments({ userId, experimentId: new ObjectId(experimentId) });
}

/**
 * Runs cannot outlive the experiment they point at: a run whose experiment is
 * gone is exactly the orphan this reference was added to make impossible.
 */
export async function deleteRunsForExperiment(userId, experimentId) {
  if (!ObjectId.isValid(experimentId)) {
    return 0;
  }

  const collection = await runs();
  const result = await collection.deleteMany({
    userId,
    experimentId: new ObjectId(experimentId),
  });

  return result.deletedCount;
}

export async function countRuns(userId) {
  const collection = await runs();
  return collection.countDocuments(userId ? { userId } : {});
}

// The catalog is shared read only reference data, so checking a model id
// against it is not a dependency on the experiments half of the project.
export async function catalogHasModel(modelId) {
  const models = await getCollection("models");
  return (await models.countDocuments({ _id: modelId }, { limit: 1 })) === 1;
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
