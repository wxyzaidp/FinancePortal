import { useQuery } from "@tanstack/react-query"

export interface SplitwiseGroup {
  id: number
  name: string
  group_type?: string
  updated_at?: string
  members?: Array<{
    id: number
    first_name: string
    last_name: string
  }>
}

interface GroupsResponse {
  groups: SplitwiseGroup[]
}

async function fetchGroups(): Promise<GroupsResponse> {
  const response = await fetch("/api/splitwise/groups")

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.error || "Failed to fetch groups")
  }

  return response.json()
}

export function useSplitwiseGroups() {
  return useQuery({
    queryKey: ["splitwise-groups"],
    queryFn: fetchGroups,
    staleTime: 5 * 60 * 1000, // 5 minutes
  })
}
