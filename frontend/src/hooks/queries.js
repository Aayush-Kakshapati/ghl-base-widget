import { useQuery } from "@tanstack/react-query";
import { apiService } from "../services/api";

export const useGetPlanListQuery = ({ location_id }) => {
  return useQuery({
    queryKey: ["planList", location_id],
    queryFn: async () => {
      const { success, data, error } = await apiService.getPlanList(location_id);
      if (success && data) {
        return data;
      } else {
        throw new Error(error || "Failed to fetch plan list");
      }
    },
    enabled: !!location_id,
  });
};

export const useGetUserPlanInfoQuery = ({ location_id }) => {
  return useQuery({
    queryKey: ["userPlanInfo", location_id],
    queryFn: async () => {
      const { success, data, error } = await apiService.getUserPlanInfo(location_id);
      if (success && data) {
        return data;
      } else {
        throw new Error(error || "Failed to fetch user plan info");
      }
    },
    enabled: !!location_id,
  });
};

export const useCurrentConnectionQuery = ({ location_id }) => {
  return useQuery({
    queryKey: ["currentConnection", location_id],
    queryFn: () => apiService.getCurrentConnection(location_id),
    enabled: !!location_id,
  });
};
