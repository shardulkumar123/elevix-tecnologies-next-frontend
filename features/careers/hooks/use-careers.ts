import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { axiosInstance } from "@/lib/api-client";

import { getJobs, saveJobs } from "@/features/admin/services/mock-data";
import { Job } from "@/features/admin/types";

// Type definitions matching NestJS Career schema
export interface CareerBackendModel {
  id: string;
  title: string;
  department: string;
  location: string;
  locationType: "Remote" | "Hybrid" | "Onsite";
  type: string;
  experienceLevel?: string;
  salaryRange: string;
  description: string;
  responsibilities?: string[];
  requirements: string[];
  tools?: string[];
  requiredSkills?: string[];
  preferredSkills?: string[];
  perks?: string[];
  benefits: string[];
  status: "Active" | "Draft" | "Closed";
  createdAt: string;
}

// Convert backend schema to frontend Job schema
export const mapBackendToFrontendJob = (c: CareerBackendModel): Job => ({
  id: c.id,
  title: c.title,
  department: c.department,
  location: c.location,
  locationType: c.locationType,
  type: c.type as Job["type"],
  experienceLevel: c.experienceLevel,
  salaryRange: c.salaryRange,
  description: c.description,
  responsibilities: c.responsibilities || [],
  requirements: c.requirements || [],
  tools: c.tools || [],
  requiredSkills: c.requiredSkills || [],
  preferredSkills: c.preferredSkills || [],
  perks: c.perks || [],
  benefits: c.benefits || [],
  status: c.status,
  createdAt: c.createdAt,
});

// Convert frontend Job schema to backend schema
export const mapFrontendToBackendCareer = (j: Partial<Job>) => ({
  title: j.title,
  department: j.department,
  location: j.location,
  locationType: j.locationType,
  type: j.type,
  experienceLevel: j.experienceLevel,
  salaryRange: j.salaryRange,
  description: j.description,
  responsibilities: j.responsibilities || [],
  requirements: j.requirements || [],
  tools: j.tools || [],
  requiredSkills: j.requiredSkills || [],
  preferredSkills: j.preferredSkills || [],
  perks: j.perks || [],
  benefits: j.benefits || [],
  status: j.status,
});

interface ApiErrorType {
  message: string;
  statusCode?: number;
  error?: string;
}

const checkAndPropagateError = (err: unknown) => {
  const apiError = err as ApiErrorType;
  if (apiError && typeof apiError.statusCode === "number") {
    throw new Error(apiError.message || "Request failed");
  }
};

export const useCareers = () => {
  return useQuery<Job[], Error>({
    queryKey: ["careers"],
    queryFn: async () => {
      try {
        const response = (await axiosInstance.get("/career")) as CareerBackendModel[];
        if (Array.isArray(response)) {
          return response.map(mapBackendToFrontendJob);
        }
        throw new Error("Invalid response format");
      } catch (err) {
        checkAndPropagateError(err);
        console.warn("Backend /career API is offline. Using simulated localStorage database.", err);
        return getJobs();
      }
    },
  });
};

export const useCreateCareer = () => {
  const queryClient = useQueryClient();
  return useMutation<Job, Error, Partial<Job>>({
    mutationFn: async (newJob) => {
      try {
        const payload = mapFrontendToBackendCareer(newJob);
        const response = (await axiosInstance.post("/career", payload)) as CareerBackendModel;
        return mapBackendToFrontendJob(response);
      } catch (err) {
        checkAndPropagateError(err);
        console.warn("Backend /career API is offline. Creating in simulated local database.", err);
        // Fallback: update localStorage
        const jobs = getJobs();
        const createdJob: Job = {
          id: `job-${Date.now()}`,
          title: newJob.title || "",
          department: newJob.department || "",
          location: newJob.location || "",
          locationType: newJob.locationType || "Remote",
          type: newJob.type || "Full-time",
          experienceLevel: newJob.experienceLevel,
          salaryRange: newJob.salaryRange || "",
          description: newJob.description || "",
          responsibilities: newJob.responsibilities || [],
          requirements: newJob.requirements || [],
          tools: newJob.tools || [],
          requiredSkills: newJob.requiredSkills || [],
          preferredSkills: newJob.preferredSkills || [],
          perks: newJob.perks || [],
          benefits: newJob.benefits || [],
          status: newJob.status || "Active",
          createdAt: new Date().toISOString(),
        };
        saveJobs([createdJob, ...jobs]);
        return createdJob;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["careers"] });
    },
  });
};

export const useUpdateCareer = () => {
  const queryClient = useQueryClient();
  return useMutation<Job, Error, { id: string; data: Partial<Job> }>({
    mutationFn: async ({ id, data }) => {
      try {
        const payload = mapFrontendToBackendCareer(data);
        const response = (await axiosInstance.patch(
          `/career/${id}`,
          payload
        )) as CareerBackendModel;
        return mapBackendToFrontendJob(response);
      } catch (err) {
        checkAndPropagateError(err);
        console.warn("Backend /career API is offline. Updating in simulated local database.", err);
        // Fallback: update localStorage
        const jobs = getJobs();
        const updated = jobs.map((j) =>
          j.id === id
            ? {
                ...j,
                ...data,
              }
            : j
        );
        saveJobs(updated);
        return updated.find((j) => j.id === id) as Job;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["careers"] });
    },
  });
};

export const useDeleteCareer = () => {
  const queryClient = useQueryClient();
  return useMutation<void, Error, string>({
    mutationFn: async (id) => {
      try {
        await axiosInstance.delete(`/career/${id}`);
      } catch (err) {
        checkAndPropagateError(err);
        console.warn(
          "Backend /career API is offline. Deleting from simulated local database.",
          err
        );
        // Fallback: update localStorage
        const jobs = getJobs();
        const updated = jobs.filter((j) => j.id !== id);
        saveJobs(updated);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["careers"] });
    },
  });
};
