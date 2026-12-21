import { sparqlEscapeUri } from 'mu';

import { WATCH_TYPES } from '../config';

function parseSparqlResults (data) {
  if (!data) return;
  const vars = data.head.vars;
  return data.results.bindings.map((binding) => {
    const obj = {};
    vars.forEach((varKey) => {
      if (binding[varKey]) {
        obj[varKey] = binding[varKey].value;
      }
    });
    return obj;
  });
}

function constructRelationPath (pathArray) {
  const sparqlPath = pathArray.map(p => {
    let uri = sparqlEscapeUri(p.uri);
    if (p.inverse) {
      uri = '^' + uri;
    }
    return uri;
  });
  return sparqlPath.join(' / ');
}

function relationPathForType (type, { reverse = false } = {}) {
  const pathDescription = WATCH_TYPES.find(t => t.type === type).pathToCase;
  const path = reverse
    ? [...pathDescription].reverse().map(p => ({ uri: p.uri, inverse: !p.inverse }))
    : pathDescription;
  return constructRelationPath(path);
}

function watchedTypeForPredicate (predicateUri) {
  return WATCH_TYPES.find(t => t.predicateToDoc.uri === predicateUri);
}

export {
  parseSparqlResults,
  constructRelationPath,
  relationPathForType,
  watchedTypeForPredicate
};
