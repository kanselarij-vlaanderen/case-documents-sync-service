import { sparqlEscape, sparqlEscapeUri, update } from 'mu';
import groupBy from 'lodash.groupby';

function graphStatementsFromQuads (quads) {
  const quadsByGraph = groupBy(quads, q => q.graph.value);
  let graphStatements = '';
  for (const [graph, triples] of Object.entries(quadsByGraph)) {
    graphStatements += `
    GRAPH ${sparqlEscapeUri(graph)} {
        ${triples.map(t => sparqlEscape(t.subject.value, t.subject.type) + ' ' +
            sparqlEscape(t.predicate.value, t.predicate.type) + ' ' +
            sparqlEscape(t.object.value, t.object.type) + ' .').join('\n        ')}
    }
`;
  }
  return graphStatements;
}

async function deleteQuads (quads) {
  const graphStatements = graphStatementsFromQuads(quads);
  if (graphStatements) {
    const queryString = `
DELETE DATA {
    ${graphStatements}
}`;
    const result = await update(queryString, { sudo: true });
    return result;
  } else {
    return null;
  }
}

async function insertQuads (quads) {
  const graphStatements = graphStatementsFromQuads(quads);
  if (graphStatements) {
    const queryString = `
INSERT DATA {
    ${graphStatements}
}`;
    const result = await update(queryString, { sudo: true });
    return result;
  } else {
    return null;
  }
}

export {
  deleteQuads,
  insertQuads
};
