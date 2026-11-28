import { queryOptions } from "@tanstack/react-query";
import { getPublicLeaderboard } from "./players.functions";

export const leaderboardQuery = queryOptions({
  queryKey: ["leaderboard"],
  queryFn: () => getPublicLeaderboard(),
  staleTime: 15_000,
});
