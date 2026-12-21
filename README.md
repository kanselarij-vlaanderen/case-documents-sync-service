# Case documents sync service
The documents-part of the [OSLO "besluitvorming"-model](https://test.data.vlaanderen.be/doc/applicatieprofiel/besluitvorming) is centered around a case (`dossier:Dossier`) that contains many documents (`dossier:Stuk`). By means of specific relationships, other entities such as subcase (`dossier:Procedurestap`) and agenda-item (`besluit:Agendapunt`) then can relate to a subset of these documents, thus representing that they use or produce these specific documents within the case.  
In practice however, it is currently desired that new documents can be added directly to a related entity, instead of first adding them to a case and linking to them afterward. Nonetheless, we want to keep the case's full set of documents up to date for accordance to the OSLO-model, since this data will be used by other parties in the near future.  
Keeping the case's documents "in sync" each time the documents in a related entity gets updated, is difficult to fully cover in the fronted. This service listens to changes in the relationships to documents through [delta's](https://github.com/mu-semtech/delta-notifier) and updates the case's documents accordingly.

## Configuration
The watched types and their paths to the case are hard-coded in `config.js`. The following environment variables can be set on the service:

| Variable             | Description                                                                                  | Default     |
|----------------------|----------------------------------------------------------------------------------------------|-------------|
| `ALLOWED_DELTA_SIZE` | Maximum body size accepted on `POST /delta`                                                  | `100mb`     |
| `CRON_PATTERN`       | [Cron pattern](https://github.com/node-cron/node-cron#cron-syntax) for the scheduled full sync | `0 * * * *` |

Use following snippet in delta-notifier config:
```js
{
  match: {
    predicate: {
      type: 'uri',
      value: 'https://data.vlaanderen.be/ns/besluitvorming#geagendeerdStuk'
    }
  },
  callback: {
    url: 'http://case-documents-sync/delta',
    method: 'POST'
  },
  options: {
    resourceFormat: 'v0.0.1',
    gracePeriod: 5000,
    ignoreFromSelf: true
  }
},
{
  match: {
    predicate: {
      type: 'uri',
      value: 'http://www.w3.org/ns/prov#generated'
    }
  },
  callback: {
    url: 'http://case-documents-sync/delta',
    method: 'POST'
  },
  options: {
    resourceFormat: 'v0.0.1',
    gracePeriod: 5000,
    ignoreFromSelf: true
  }
}
```

## Available endpoints

#### POST /delta

Internal endpoint for receiving deltas from the [delta-notifier](https://github.com/mu-semtech/delta-notifier)

#### POST /cases/:id/sync

Endpoint to manually trigger a sync of the documents of one case, identified by its `mu:uuid`.

Use it when deltas are not enough, for example when a subcase and its documents have moved to a different case.

Returns `204` with an empty body when the case was found and synced, `404` when no case with that ID exists, and `500` when the sync fails.

#### POST /run

Runs a full sync on demand, the same one the cron job runs according to `CRON_PATTERN`. It re-syncs every case whose documents are out of sync with the entities related to it, and leaves cases that are already in sync alone. This catches up on deltas the service missed.

Returns `200` when the sync has completed. As this can take a while on a large dataset, the response is only sent afterward.
