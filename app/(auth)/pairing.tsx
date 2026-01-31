import { View, Text, TextInput, Pressable, Share, Alert } from "react-native";
import { useState, useEffect } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { router } from "expo-router";
import * as Haptics from "expo-haptics";
import { useAuthStore } from "../../stores/authStore";

type Mode = "choose" | "generate" | "enter";

export default function PairingScreen() {
  const [mode, setMode] = useState<Mode>("choose");
  const [inputCode, setInputCode] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const authUser = useAuthStore((state) => state.user);
  const devToken = authUser?.email 
    ? `dev_${authUser.email.replace(/[^a-zA-Z0-9]/g, "_")}`
    : undefined;

  const pendingCode = useQuery(
    api.pairs.getPendingPairCode,
    devToken ? { devToken } : "skip"
  );
  
  const pairData = useQuery(
    api.pairs.getCurrentPair,
    devToken ? { devToken } : "skip"
  );
  
  const generateCode = useMutation(api.pairs.generatePairCode);
  const joinWithCode = useMutation(api.pairs.joinWithCode);

  // Check if pairing completed
  useEffect(() => {
    if (pairData?.partner) {
      router.replace("/(tabs)");
    }
  }, [pairData]);

  const handleGenerateCode = async () => {
    if (!devToken) return;
    setIsLoading(true);
    try {
      await generateCode({ devToken });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setMode("generate");
    } catch (error: any) {
      Alert.alert("Error", error.message || "Failed to generate code. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleJoinWithCode = async () => {
    if (!devToken) return;
    if (inputCode.length !== 6) {
      Alert.alert("Invalid Code", "Please enter a 6-character code.");
      return;
    }

    setIsLoading(true);
    try {
      await joinWithCode({ pairCode: inputCode, devToken });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      // Navigation will happen via useEffect when pairData updates
    } catch (error: any) {
      Alert.alert("Error", error.message || "Invalid code. Please try again.");
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleShareCode = async (code: string) => {
    try {
      await Share.share({
        message: `Join me on CoupleSync! Use code: ${code}`,
      });
    } catch {
      // User cancelled or error
    }
  };

  // Show the generate code view
  if (mode === "generate" && pendingCode) {
    return (
      <SafeAreaView className="flex-1 bg-warmgray">
        <View className="flex-1 px-6 justify-center">
          <View className="items-center mb-8">
            <Text className="text-2xl font-bold text-charcoal mb-2">Your Pair Code</Text>
            <Text className="text-charcoal-light text-center">
              Share this code with your partner
            </Text>
          </View>

          {/* Code Display */}
          <View className="bg-white rounded-2xl p-8 items-center mb-8 shadow-sm">
            <Text className="text-5xl font-bold text-coral tracking-widest">
              {pendingCode.pairCode}
            </Text>
            <Text className="text-charcoal-light mt-4 text-sm">
              Expires in 24 hours
            </Text>
          </View>

          <Pressable
            onPress={() => handleShareCode(pendingCode.pairCode)}
            className="bg-coral py-4 rounded-xl items-center mb-4"
          >
            <Text className="text-white font-semibold text-lg">Share Code</Text>
          </Pressable>

          <Pressable
            onPress={() => setMode("choose")}
            className="py-4 items-center"
          >
            <Text className="text-charcoal-light font-medium">Back</Text>
          </Pressable>

          <View className="mt-8 p-4 bg-coral/10 rounded-xl">
            <Text className="text-charcoal text-center text-sm">
              💡 Waiting for your partner to enter the code...
            </Text>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  // Show the enter code view
  if (mode === "enter") {
    return (
      <SafeAreaView className="flex-1 bg-warmgray">
        <View className="flex-1 px-6 justify-center">
          <View className="items-center mb-8">
            <Text className="text-2xl font-bold text-charcoal mb-2">Enter Pair Code</Text>
            <Text className="text-charcoal-light text-center">
              Enter the code your partner shared with you
            </Text>
          </View>

          {/* Code Input */}
          <TextInput
            className="bg-white rounded-xl px-4 py-5 text-center text-3xl font-bold text-charcoal tracking-widest border border-warmgray-200 mb-8"
            placeholder="XXXXXX"
            placeholderTextColor="#D6D3D1"
            value={inputCode}
            onChangeText={(text) => setInputCode(text.toUpperCase().slice(0, 6))}
            autoCapitalize="characters"
            autoCorrect={false}
            maxLength={6}
          />

          <Pressable
            onPress={handleJoinWithCode}
            disabled={isLoading || inputCode.length !== 6}
            className={`py-4 rounded-xl items-center mb-4 ${
              inputCode.length === 6 && !isLoading ? "bg-coral" : "bg-coral/50"
            }`}
          >
            <Text className="text-white font-semibold text-lg">
              {isLoading ? "Joining..." : "Join Partner"}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setMode("choose")}
            className="py-4 items-center"
          >
            <Text className="text-charcoal-light font-medium">Back</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  // Choose mode (default)
  return (
    <SafeAreaView className="flex-1 bg-warmgray">
      <View className="flex-1 px-6 justify-center">
        <View className="items-center mb-12">
          <Text className="text-3xl font-bold text-charcoal mb-2">Pair with Partner</Text>
          <Text className="text-charcoal-light text-center text-lg">
            Connect with your significant other
          </Text>
        </View>

        <Pressable
          onPress={handleGenerateCode}
          disabled={isLoading}
          className={`bg-coral py-5 rounded-xl items-center mb-4 ${isLoading ? "opacity-50" : ""}`}
        >
          <Text className="text-white font-semibold text-lg">Generate Pair Code</Text>
          <Text className="text-white/80 text-sm mt-1">Create a code to share</Text>
        </Pressable>

        <Pressable
          onPress={() => setMode("enter")}
          className="bg-white border border-warmgray-200 py-5 rounded-xl items-center"
        >
          <Text className="text-charcoal font-semibold text-lg">Enter Pair Code</Text>
          <Text className="text-charcoal-light text-sm mt-1">I have a code from my partner</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}
