import { SharedArray } from 'k6/data';

export const massaUsuarios = new SharedArray('usuarios', function () {
  return JSON.parse(open('../../data/users.json'));
});

export const massaBuscas = new SharedArray('buscas', function () {
  return JSON.parse(open('../../data/searchQueries.json'));
});
