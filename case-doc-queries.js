import { query, sparqlEscapeString, sparqlEscapeUri, update } from 'mu';

import { GRAPH, WATCH_TYPES } from './config';
import { parseSparqlResults, relationPathForType } from './lib/query-util';

async function syncCaseDocuments (caseUri) {
  await deleteObsoleteCaseDocuments(caseUri);
  await insertMissingCaseDocuments(caseUri);
}

async function syncOutdatedCaseDocuments () {
  await deleteObsoleteCaseDocuments();
  await insertMissingCaseDocuments();
}

async function findCaseByUuid (caseId) {
  const result = await query(`
PREFIX mu: <http://mu.semte.ch/vocabularies/core/>
PREFIX dossier: <https://data.vlaanderen.be/ns/dossier#>

SELECT ?case
WHERE {
    GRAPH ${sparqlEscapeUri(GRAPH)} {
        ?case a dossier:Dossier ;
              mu:uuid ${sparqlEscapeString(caseId)} .
    }
}
LIMIT 1
  `, { sudo: true });
  const parsedResults = parseSparqlResults(result);
  return parsedResults.length ? parsedResults[0].case : null;
}

async function findRelatedCaseForSubject (subject, type) {
  const result = await query(`
SELECT DISTINCT ?case
WHERE {
    GRAPH ${sparqlEscapeUri(GRAPH)} {
        ${sparqlEscapeUri(subject)} a ${sparqlEscapeUri(type)} ;
              ${relationPathForType(type)} ?case .
    }
}
LIMIT 1
  `, { sudo: true });
  const parsedResults = parseSparqlResults(result);
  return parsedResults.length ? parsedResults[0].case : null;
}

async function deleteObsoleteCaseDocuments (caseUri) {
  const documentNotRelatedToCase = WATCH_TYPES.map(({ type, predicateToDoc }) => `
        FILTER NOT EXISTS {
            ?entity ${relationPathForType(type)} ?case .
            ?entity ${sparqlEscapeUri(predicateToDoc.uri)} ?doc .
        }`).join('\n');

  await update(`
PREFIX dossier: <https://data.vlaanderen.be/ns/dossier#>
DELETE {
    GRAPH ${sparqlEscapeUri(GRAPH)} {
        ?case <https://data.vlaanderen.be/ns/dossier#Dossier.bestaatUit> ?doc .
    }
}
WHERE {
    GRAPH ${sparqlEscapeUri(GRAPH)} {
        ${caseUri ? `BIND (${sparqlEscapeUri(caseUri)} AS ?case)` : ''}
        ?case <https://data.vlaanderen.be/ns/dossier#Dossier.bestaatUit> ?doc .
        ${documentNotRelatedToCase}
    }
}
  `, { sudo: true });
}

async function insertMissingCaseDocuments (caseUri) {
  const documentsReachableFromCase = WATCH_TYPES.map(({ type, predicateToDoc }) => `
        {
            ?entity ${relationPathForType(type)} ?case .
            ?entity ${sparqlEscapeUri(predicateToDoc.uri)} ?doc .
            FILTER NOT EXISTS { ?case <https://data.vlaanderen.be/ns/dossier#Dossier.bestaatUit> ?doc . }
        }`).join('\n        UNION\n        ');

  await update(`
PREFIX dossier: <https://data.vlaanderen.be/ns/dossier#>
INSERT {
    GRAPH ${sparqlEscapeUri(GRAPH)} {
        ?case <https://data.vlaanderen.be/ns/dossier#Dossier.bestaatUit> ?doc .
    }
}
WHERE {
    GRAPH ${sparqlEscapeUri(GRAPH)} {
        ${caseUri ? `BIND (${sparqlEscapeUri(caseUri)} AS ?case)` : ''}
        ?case a dossier:Dossier .
        ${documentsReachableFromCase}
    }
}
  `, { sudo: true });
}

export {
  findCaseByUuid,
  findRelatedCaseForSubject,
  syncCaseDocuments,
  syncOutdatedCaseDocuments
};
