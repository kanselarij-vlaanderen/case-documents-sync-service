const ALLOWED_DELTA_SIZE = process.env.ALLOWED_DELTA_SIZE || '100mb';
const CRON_PATTERN = process.env.CRON_PATTERN || '0 * * * *';

const GRAPH = 'http://mu.semte.ch/graphs/organizations/kanselarij';

const WATCH_TYPES = [
  {
    type: 'http://data.vlaanderen.be/ns/besluit#Agendapunt',
    predicateToDoc: { uri: 'https://data.vlaanderen.be/ns/besluitvorming#geagendeerdStuk', inverse: false },
    pathToCase: [
      { uri: 'https://data.vlaanderen.be/ns/besluitvorming#genereertAgendapunt', inverse: true },
      { uri: 'https://data.vlaanderen.be/ns/besluitvorming#vindtPlaatsTijdens', inverse: false },
      { uri: 'https://data.vlaanderen.be/ns/dossier#doorloopt', inverse: true },
      { uri: 'https://data.vlaanderen.be/ns/dossier#Dossier.isNeerslagVan', inverse: true }
    ]
  },
  {
    type: 'http://mu.semte.ch/vocabularies/ext/Indieningsactiviteit',
    predicateToDoc: { uri: 'http://www.w3.org/ns/prov#generated', inverse: false },
    pathToCase: [
      { uri: 'http://mu.semte.ch/vocabularies/ext/indieningVindtPlaatsTijdens', inverse: false },
      { uri: 'https://data.vlaanderen.be/ns/dossier#doorloopt', inverse: true },
      { uri: 'https://data.vlaanderen.be/ns/dossier#Dossier.isNeerslagVan', inverse: true }
    ]
  }
];

const UPDATEABLE_PREDICATES = WATCH_TYPES.map(t => t.predicateToDoc.uri);

// A change on one of these predicates means an entity of the mapped type was
// moved to another case, which may leave documents behind on the case it came
// from. Only moves trigger removals of case documents.
const MOVE_PREDICATES = {
  'https://data.vlaanderen.be/ns/dossier#doorloopt': 'http://data.vlaanderen.be/ns/besluit#Agendapunt'
};

export {
  ALLOWED_DELTA_SIZE,
  CRON_PATTERN,
  GRAPH,
  WATCH_TYPES,
  UPDATEABLE_PREDICATES,
  MOVE_PREDICATES
};
