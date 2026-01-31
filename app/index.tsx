import { Redirect } from "expo-router";
import { useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
import { View, ActivityIndicator } from "react-native";
import { useAuthStore } from "../stores/authStore";
import { useEffect, useState } from "react";

export default function Index() {
  const authUser = useAuthStore((state) => state.user);
  const [isHydrated, setIsHydrated] = useState(false);
  
  // Create devToken from email
  const devToken = authUser?.email 
    ? `dev_${authUser.email.replace(/[^a-zA-Z0-9]/g, "_")}`
    : undefined;
  
  // Query user from Convex using dev token
  const user = useQuery(
    api.users.getUserByDevToken, 
    devToken ? { devToken } : "skip"
  );
  
  // Query pair status
  const pairData = useQuery(
    api.pairs.getCurrentPair,
    devToken ? { devToken } : "skip"
  );

  // Wait for zustand to hydrate from storage
  useEffect(() => {
    const timer = setTimeout(() => setIsHydrated(true), 100);
    return () => clearTimeout(timer);
  }, []);

  // Loading state
  if (!isHydrated || (authUser && user === undefined)) {
    return (
      <View className="flex-1 items-center justify-center bg-warmgray">
        <ActivityIndicator size="large" color="#F87171" />
      </View>
    );
  }

  // Not authenticated locally - go to auth
  if (!authUser) {
    return <Redirect href="/(auth)/login" />;
  }

  // Not in Convex yet or not paired - go to pairing
  if (!user || !user.pairId) {
    return <Redirect href="/(auth)/pairing" />;
  }

  // Check if pair is complete (has both users)
  if (!pairData?.partner) {
    return <Redirect href="/(auth)/pairing" />;
  }

  // Fully authenticated and paired - go to main app
  return <Redirect href="/(tabs)" />;
}
