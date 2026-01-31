import { View, Text, Pressable, Alert, Switch, TextInput } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useState, useEffect } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../convex/_generated/api";
import { router } from "expo-router";
import * as Haptics from "expo-haptics";
import { useAuthStore } from "../stores/authStore";

export default function SettingsScreen() {
  const authUser = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  
  const devToken = authUser?.email 
    ? `dev_${authUser.email.replace(/[^a-zA-Z0-9]/g, "_")}`
    : undefined;

  const pairData = useQuery(
    api.pairs.getCurrentPair,
    devToken ? { devToken } : "skip"
  );
  const updateProfile = useMutation(api.users.updateProfile);
  const unpair = useMutation(api.pairs.unpair);

  const [displayName, setDisplayName] = useState("");
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [isEditing, setIsEditing] = useState(false);

  useEffect(() => {
    if (pairData?.currentUser?.displayName) {
      setDisplayName(pairData.currentUser.displayName);
    }
  }, [pairData?.currentUser?.displayName]);

  const handleUpdateProfile = async () => {
    if (!displayName.trim() || !devToken) return;
    try {
      await updateProfile({ displayName: displayName.trim(), devToken });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setIsEditing(false);
    } catch (error) {
      Alert.alert("Error", "Failed to update profile");
    }
  };

  const handleUnpair = () => {
    Alert.alert(
      "Unpair from Partner",
      "Are you sure you want to unpair? This will end your connection and you'll need to pair again.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Unpair",
          style: "destructive",
          onPress: async () => {
            if (!devToken) return;
            try {
              await unpair({ devToken });
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              router.replace("/(auth)/pairing");
            } catch (error) {
              Alert.alert("Error", "Failed to unpair");
            }
          },
        },
      ]
    );
  };

  const handleLogout = () => {
    Alert.alert(
      "Log Out",
      "Are you sure you want to log out?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Log Out",
          style: "destructive",
          onPress: async () => {
            await logout();
            router.replace("/(auth)/login");
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView className="flex-1 bg-warmgray" edges={["bottom"]}>
      <View className="flex-1 px-4 py-4">
        {/* Profile Section */}
        <View className="bg-white rounded-xl mb-6 overflow-hidden">
          <View className="px-4 py-3 bg-warmgray-100 border-b border-warmgray-200">
            <Text className="text-charcoal font-semibold">Profile</Text>
          </View>

          <View className="p-4">
            <View className="flex-row items-center mb-4">
              {/* Avatar */}
              <View className="w-16 h-16 rounded-full bg-coral/20 items-center justify-center border-2 border-coral mr-4">
                <Text className="text-coral text-2xl font-bold">
                  {displayName?.[0]?.toUpperCase() || "?"}
                </Text>
              </View>

              {/* Name */}
              {isEditing ? (
                <View className="flex-1 flex-row items-center">
                  <TextInput
                    className="flex-1 bg-warmgray rounded-lg px-3 py-2 text-charcoal"
                    value={displayName}
                    onChangeText={setDisplayName}
                    placeholder="Your name"
                    autoFocus
                  />
                  <Pressable onPress={handleUpdateProfile} className="ml-2 px-3 py-2">
                    <Text className="text-coral font-medium">Save</Text>
                  </Pressable>
                </View>
              ) : (
                <View className="flex-1 flex-row items-center justify-between">
                  <View>
                    <Text className="text-charcoal text-lg font-medium">
                      {pairData?.currentUser?.displayName || "Your Name"}
                    </Text>
                    <Text className="text-charcoal-light text-sm">
                      {authUser?.email || ""}
                    </Text>
                  </View>
                  <Pressable onPress={() => setIsEditing(true)}>
                    <Text className="text-coral font-medium">Edit</Text>
                  </Pressable>
                </View>
              )}
            </View>
          </View>
        </View>

        {/* Partner Section */}
        {pairData?.partner && (
          <View className="bg-white rounded-xl mb-6 overflow-hidden">
            <View className="px-4 py-3 bg-warmgray-100 border-b border-warmgray-200">
              <Text className="text-charcoal font-semibold">Your Partner</Text>
            </View>

            <View className="p-4">
              <View className="flex-row items-center">
                <View className="w-12 h-12 rounded-full bg-coral/20 items-center justify-center border-2 border-coral mr-3">
                  <Text className="text-coral text-xl font-bold">
                    {pairData.partner.displayName?.[0]?.toUpperCase() || "?"}
                  </Text>
                </View>
                <View>
                  <Text className="text-charcoal text-lg font-medium">
                    {pairData.partner.displayName}
                  </Text>
                  <Text className="text-charcoal-light text-sm">
                    Paired since{" "}
                    {new Date(pairData.pair.createdAt).toLocaleDateString()}
                  </Text>
                </View>
              </View>
            </View>
          </View>
        )}

        {/* Notifications Section */}
        <View className="bg-white rounded-xl mb-6 overflow-hidden">
          <View className="px-4 py-3 bg-warmgray-100 border-b border-warmgray-200">
            <Text className="text-charcoal font-semibold">Notifications</Text>
          </View>

          <View className="px-4 py-4 flex-row items-center justify-between">
            <View>
              <Text className="text-charcoal font-medium">Nudge Notifications</Text>
              <Text className="text-charcoal-light text-sm">
                Get notified when your partner nudges you
              </Text>
            </View>
            <Switch
              value={notificationsEnabled}
              onValueChange={setNotificationsEnabled}
              trackColor={{ false: "#D6D3D1", true: "#F87171" }}
              thumbColor="#FFFFFF"
            />
          </View>
        </View>

        {/* Actions Section */}
        <View className="bg-white rounded-xl overflow-hidden">
          <Pressable
            onPress={handleUnpair}
            className="px-4 py-4 border-b border-warmgray-200"
          >
            <Text className="text-red-500 font-medium">Unpair from Partner</Text>
          </Pressable>

          <Pressable onPress={handleLogout} className="px-4 py-4">
            <Text className="text-charcoal font-medium">Log Out</Text>
          </Pressable>
        </View>

        {/* Version */}
        <View className="mt-auto pt-6">
          <Text className="text-center text-charcoal-light/60 text-sm">
            CoupleSync v1.0.0
          </Text>
        </View>
      </View>
    </SafeAreaView>
  );
}
