import { app, errorHandler } from 'mu';
import bodyParser from 'body-parser';
import cron from 'node-cron';

import * as deltaUtil from './lib/delta-util';
import { findCaseByUuid, findRelatedCaseForSubject, syncCaseDocuments, syncOutdatedCaseDocuments } from './case-doc-queries';
import { ALLOWED_DELTA_SIZE, CRON_PATTERN, WATCH_TYPES } from './config';

cron.schedule(CRON_PATTERN, async () => {
  try {
    console.log(`[cron] Running case-documents sync (pattern: ${CRON_PATTERN})...`);
    const response = await fetch('http://localhost/run', { method: 'POST' });
    if (response.ok) {
      console.log('[cron] Case-documents sync completed.');
    } else {
      throw new Error(`POST /run responded with status ${response.status}`);
    }
  } catch (err) {
    console.error(`[cron] Case-documents sync failed:`, err);
    console.trace(err);
  }
});

app.post('/run', async (req, res, next) => {
  try {
    console.log('Running case-documents sync...');
    await syncOutdatedCaseDocuments();
    console.log('Case-documents sync completed.');
    return res.status(200).send({ message: 'Case-documents sync completed.' });
  } catch (err) {
    console.trace(err);
    const error = new Error(err.message || 'Something went wrong while running case-documents sync.');
    error.status = 500;
    return next(error);
  }
});

app.post('/cases/:id/sync', async (req, res, next) => {
  try {
    const caseUri = await findCaseByUuid(req.params.id);
    if (caseUri) {
      await syncCaseDocuments(caseUri);
      return res.status(204).send();
    } else {
      return next({ message: `No case found with ID ${req.params.id}`, status: 404 });
    }
  } catch (err) {
    console.trace(err);
    return next({ message: err.message, status: 500 });
  }
});

app.post('/delta', bodyParser.json({ limit: ALLOWED_DELTA_SIZE }), async (req, res) => {
  res.status(202).end();
  const insertionDeltas = req.body.flatMap(d => d.inserts);
  const deletionDeltas = req.body.flatMap(d => d.deletes);
  if (insertionDeltas.length || deletionDeltas.length) {
    for (const { type, predicateToDoc } of WATCH_TYPES) {
      const documentDeltas = deltaUtil.filterByPredicate([...insertionDeltas, ...deletionDeltas], [predicateToDoc.uri]);
      const subjectUris = deltaUtil.uniqueSubjects(documentDeltas);
      if (subjectUris.length) {
        console.log(`Received deltas for ${subjectUris.length} ${type} subject(s) that need updates in their case.`);
        for (const subjectUri of subjectUris) {
          const caseUri = await findRelatedCaseForSubject(subjectUri, type);
          if (caseUri) {
            await syncCaseDocuments(caseUri);
          }
        }
      }
    }

    const subcaseMovementDeltas = deltaUtil.filterByPredicate([...insertionDeltas, ...deletionDeltas], ['https://data.vlaanderen.be/ns/dossier#doorloopt']);
    const caseUris = deltaUtil.uniqueSubjects(subcaseMovementDeltas);
    if (caseUris.length) {
      console.log(`Received deltas for ${caseUris.length} case(s) whose documents need updates.`);
      for (const caseUri of caseUris) {
        await syncCaseDocuments(caseUri);
      }
    }
  }
});

app.use(errorHandler);
