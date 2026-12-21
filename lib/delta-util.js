function deletionDeltas (deltaBody) {
  return deltaBody.map(d => d.deletes).reduce((ds, d) => Array.prototype.concat.apply(ds, d));
}

function insertionDeltas (deltaBody) {
  return deltaBody.map(d => d.inserts).reduce((ds, d) => Array.prototype.concat.apply(ds, d));
}

function filterByPredicate (deltaArray, predicates) {
  return deltaArray.filter(d => predicates.includes(d.predicate.value));
}

function uniqueSubjects (deltaArray) {
  return [...new Set(deltaArray.map(d => d.subject.value))];
}

export {
  deletionDeltas,
  insertionDeltas,
  filterByPredicate,
  uniqueSubjects
};
