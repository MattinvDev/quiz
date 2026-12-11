import { ClientSession } from '@/types/quiz';

/** Place per team id, by the given score: teams with the same score share a place (1, 2, 2, 4). */
export const teamPlaces = (teams: ClientSession[], scoreOf: (team: ClientSession) => number) =>
  new Map(teams.map((team) => [team.id, 1 + teams.filter((other) => scoreOf(other) > scoreOf(team)).length]));
