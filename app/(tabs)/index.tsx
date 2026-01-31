import { View, Text, Pressable, Image } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { router } from "expo-router";
import * as Haptics from "expo-haptics";
import { useState, useEffect } from "react";
import { useAuthStore } from "../../stores/authStore";
import { usePushNotifications } from "../../hooks/usePushNotifications";
import PulseCanvas from "../../components/PulseCanvas";
import { usePresence } from "../../hooks/usePresence";

export default function HomeScreen() {
  const authUser = useAuthStore((state) => state.user);
  const devToken = authUser?.email 
    ? `dev_${authUser.email.replace(/[^a-zA-Z0-9]/g, "_")}`
    : undefined;

  const pairData = useQuery(
    api.pairs.getCurrentPair,
    devToken ? { devToken } : "skip"
  );
  const nudgeCounts = useQuery(
    api.nudges.getTodayNudgeCounts,
    devToken ? { devToken } : "skip"
  );
  const sendNudge = useMutation(api.nudges.sendNudge);
  const savePushToken = useMutation(api.users.savePushToken);
  
  const [isPressed, setIsPressed] = useState(false);
  const { expoPushToken } = usePushNotifications();
  const { partnerPresence } = usePresence();

  // Save push token when available
  useEffect(() => {
    if (expoPushToken && devToken) {
      savePushToken({ pushToken: expoPushToken, devToken });
    }
  }, [expoPushToken, devToken]);

  const handleNudge = async () => {
    if (!devToken) return;
    
    // Haptic feedback
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    try {
      await sendNudge({ devToken });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (error) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }
  };

  const partner = pairData?.partner;
  const currentUser = pairData?.currentUser;

  return (
    <View className="flex-1 bg-warmgray">
      {/* Background Drawing Layer */}
      <PulseCanvas />

      <SafeAreaView className="flex-1" pointerEvents="box-none">
        {/* Header */}
        <View className="flex-row justify-between items-center px-6 py-4" pointerEvents="box-none">
          <View className="items-center">
            <View className="w-16 h-16 rounded-full bg-coral/20 items-center justify-center border-2 border-coral bg-white">
              {currentUser?.avatarUrl ? (
                <Image
                  source={{ uri: currentUser.avatarUrl }}
                  className="w-full h-full rounded-full"
                />
              ) : (
                <Text className="text-coral text-2xl font-bold">
                  {currentUser?.displayName?.[0]?.toUpperCase() || "?"}
                </Text>
              )}
            </View>
            <Text className="text-charcoal-light text-sm mt-1">You</Text>
          </View>

          {/* Settings */}
          <Pressable
            onPress={() => router.push("/settings")}
            className="p-2 bg-white/80 rounded-full"
          >
            <View className="w-8 h-8 items-center justify-center">
              <Text className="text-charcoal-light text-2xl">⚙️</Text>
            </View>
          </Pressable>

          <View className="items-center">
            <View className={`w-16 h-16 rounded-full items-center justify-center border-2 bg-white ${
              partnerPresence?.isOnline ? "border-green-500 shadow-green-500/50 shadow-lg" : "border-coral bg-coral/20"
            }`}>
              {partner?.avatarUrl ? (
                <Image
                  source={{ uri: partner.avatarUrl }}
                  className="w-full h-full rounded-full"
                />
              ) : (
                <Text className="text-coral text-2xl font-bold">
                  {partner?.displayName?.[0]?.toUpperCase() || "?"}
                </Text>
              )}
            </View>
            <Text className="text-charcoal-light text-sm mt-1">
              {partner?.displayName || "Partner"}
            </Text>
            {partnerPresence?.isOnline && (
              <View className="absolute -bottom-1 bg-green-500 px-2 py-0.5 rounded-full">
                <Text className="text-[10px] text-white font-bold">ONLINE</Text>
              </View>
            )}
          </View>
        </View>

        {/* Main Interaction Area */}
        <View className="flex-1 items-center justify-center px-6" pointerEvents="box-none">
          {/* Nudge Button */}
          <Pressable
            onPressIn={() => setIsPressed(true)}
            onPressOut={() => setIsPressed(false)}
            onPress={handleNudge}
            className={`w-48 h-48 rounded-full bg-coral items-center justify-center shadow-lg ${
              isPressed ? "opacity-80 scale-95" : ""
            }`}
            style={{
              shadowColor: "#F87171",
              shadowOffset: { width: 0, height: 8 },
              shadowOpacity: 0.3,
              shadowRadius: 16,
              elevation: 8,
              transform: [{ scale: isPressed ? 0.95 : 1 }],
            }}
          >
            <Text className="text-white text-3xl font-bold">PULSE</Text>
            <Text className="text-white/80 text-sm mt-1">Hold to feel</Text>
          </Pressable>

          {/* Stats */}
          <View className="mt-12 w-full" pointerEvents="none">
            <View className="flex-row justify-center space-x-8">
              <View className="items-center bg-white/60 p-3 rounded-xl">
                <Text className="text-4xl font-bold text-coral">
                  {nudgeCounts?.myCount || 0}
                </Text>
                <Text className="text-charcoal-light text-sm">You</Text>
              </View>

              <View className="items-center bg-white/60 p-3 rounded-xl">
                <Text className="text-4xl font-bold text-coral">
                  {nudgeCounts?.partnerCount || 0}
                </Text>
                <Text className="text-charcoal-light text-sm">Partner</Text>
              </View>
            </View>
          </View>
        </View>

        <View className="px-6 pb-4 items-center" pointerEvents="none">
          <Text className="text-charcoal-light/60 text-xs text-center bg-white/50 px-2 py-1 rounded-full">
            Draw on the background to share a touch
          </Text>
        </View>
      </SafeAreaView>
    </View>
  );
}
