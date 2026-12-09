/**
 * Give every existing run the experimentId it now needs.
 *
 * Runs used to name their experiment with a free text label, so the only thing
 * linking the two collections was a matching string. This walks the runs that
 * have no experimentId yet and resolves each label against the titles of that
 * same user's experiments.
 *
 * Two cases cannot be resolved and are reported rather than guessed at:
 *
 *   unmatched  the label matches no experiment title, which is the orphan the
 *              reference exists to make impossible from now on
 *   ambiguous  the label matches more than one experiment, so picking either
 *              one would be inventing a relationship that was never recorded
 *
 * Nothing is written for either case. Run with --apply to write; without it the
 * script only reports what it would do.
 */
import { closeDb, getCollection } from "../server/db/client.js";

const APPLY = process.argv.includes("--apply");

async function main() {
  const experiments = await getCollection("experiments");
  const runs = await getCollection("runs");

  const pending = await runs
    .find(
      { experimentId: { $exists: false } },
      { projection: { userId: 1, experimentLabel: 1 } }
    )
    .toArray();

  if (pending.length === 0) {
    console.log("Every run already has an experimentId. Nothing to do.");
    return;
  }

  console.log("Runs without an experimentId: " + pending.length);

  // One lookup per user, keyed by title, rather than a query per run.
  const byUser = new Map();

  for (const run of pending) {
    if (!byUser.has(run.userId)) {
      const owned = await experiments
        .find({ userId: run.userId }, { projection: { title: 1 } })
        .toArray();

      const titles = new Map();

      for (const experiment of owned) {
        const seen = titles.get(experiment.title);
        // A title held by two experiments cannot identify one of them.
        titles.set(experiment.title, seen ? "ambiguous" : experiment._id);
      }

      byUser.set(run.userId, titles);
    }
  }

  const matched = [];
  const unmatched = [];
  const ambiguous = [];

  for (const run of pending) {
    const found = byUser.get(run.userId).get(run.experimentLabel);

    if (found === undefined) {
      unmatched.push(run);
    } else if (found === "ambiguous") {
      ambiguous.push(run);
    } else {
      matched.push({ _id: run._id, experimentId: found });
    }
  }

  console.log("  resolved to an experiment : " + matched.length);
  console.log("  label matches nothing     : " + unmatched.length);
  console.log("  label matches several     : " + ambiguous.length);

  for (const run of unmatched) {
    console.log("    unmatched: " + JSON.stringify(run.experimentLabel));
  }

  for (const run of ambiguous) {
    console.log("    ambiguous: " + JSON.stringify(run.experimentLabel));
  }

  if (!APPLY) {
    console.log("\nDry run. Nothing was written. Pass --apply to write.");
    return;
  }

  if (matched.length > 0) {
    const result = await runs.bulkWrite(
      matched.map((run) => ({
        updateOne: {
          filter: { _id: run._id },
          update: { $set: { experimentId: run.experimentId } },
        },
      }))
    );

    console.log("\nUpdated " + result.modifiedCount + " runs.");
  }

  if (unmatched.length > 0 || ambiguous.length > 0) {
    console.log(
      "Left " +
        (unmatched.length + ambiguous.length) +
        " runs untouched. They have no experiment to point at, so they need " +
        "deleting or reassigning by hand."
    );
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(closeDb);
