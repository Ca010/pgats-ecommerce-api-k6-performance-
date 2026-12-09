import { SharedArray } from 'k6/data';

/**
 * SharedArray loads external JSON test data once into memory and shares it
 * across all VUs (Data-Driven Testing) without duplicating RAM per VU.
 */
export const usersData = new SharedArray('seeded_users', function () {
  return JSON.parse(open('../../data/users.json'));
});

export const searchQueriesData = new SharedArray('search_queries', function () {
  return JSON.parse(open('../../data/searchQueries.json'));
});
