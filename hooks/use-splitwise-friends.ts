import { useQuery } from "@tanstack/react-query"

export interface SplitwiseFriend {
  id: number
  first_name: string
  last_name: string
  email?: string
  picture?: {
    small?: string
    medium?: string
    large?: string
  }
}

interface FriendsResponse {
  friends: SplitwiseFriend[]
}

async function fetchFriends(): Promise<FriendsResponse> {
  const response = await fetch("/api/splitwise/friends")

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.error || "Failed to fetch friends")
  }

  return response.json()
}

export function useSplitwiseFriends() {
  return useQuery({
    queryKey: ["splitwise-friends"],
    queryFn: fetchFriends,
    staleTime: 5 * 60 * 1000, // 5 minutes
  })
}
