import { queryOptions } from "@tanstack/react-query";
import { getPublishedLevels } from "./levels.functions";
import { toLevels } from "./levels";

/** Published levels in map order, numbered for learners. */
export const levelsQuery = queryOptions({
  queryKey: ["levels"],
  queryFn: async () => toLevels(await getPublishedLevels()),
  staleTime: 60_000,
});
