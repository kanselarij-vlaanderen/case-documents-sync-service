function filterByPredicate (deltaArray, predicates) {
  return deltaArray.filter(d => predicates.includes(d.predicate.value));
}

function uniqueSubjects (deltaArray) {
  return [...new Set(deltaArray.map(d => d.subject.value))];
}

export {
  filterByPredicate,
  uniqueSubjects
};
