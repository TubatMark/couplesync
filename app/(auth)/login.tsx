import { View, Text, TextInput, Pressable, KeyboardAvoidingView, Platform, Alert } from "react-native";
import { useState } from "react";
import { SafeAreaView } from "react-native-safe-area-context";
import { useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { router } from "expo-router";
import { useAuthStore } from "../../stores/authStore";

export default function LoginScreen() {
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  
  const devLogin = useMutation(api.users.devLogin);
  const login = useAuthStore((state) => state.login);

  const handleLogin = async () => {
    if (!email.trim()) return;
    
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      Alert.alert("Invalid Email", "Please enter a valid email address");
      return;
    }
    
    setIsLoading(true);
    
    try {
      const displayName = email.split("@")[0];
      const devToken = `dev_${email.replace(/[^a-zA-Z0-9]/g, "_")}`;
      
      // Create/login user in Convex
      await devLogin({
        email,
        displayName,
        devToken,
      });
      
      // Store locally
      await login(email);
      
      // Navigate to pairing
      router.replace("/(auth)/pairing");
    } catch (error) {
      console.error("Login error:", error);
      Alert.alert("Login Failed", "Something went wrong. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-warmgray">
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        className="flex-1"
      >
        <View className="flex-1 px-6 justify-center">
          {/* Logo / Title */}
          <View className="items-center mb-12">
            <Text className="text-4xl font-bold text-coral mb-2">CoupleSync</Text>
            <Text className="text-charcoal-light text-center text-lg">
              Stay connected with your partner
            </Text>
          </View>

          {/* Login Form */}
          <View className="space-y-4">
            <View>
              <Text className="text-charcoal font-medium mb-2">Email</Text>
              <TextInput
                className="bg-white rounded-xl px-4 py-4 text-charcoal text-lg border border-warmgray-200"
                placeholder="Enter your email"
                placeholderTextColor="#A8A29E"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                editable={!isLoading}
              />
            </View>

            <Pressable
              onPress={handleLogin}
              disabled={isLoading || !email.trim()}
              className={`mt-6 py-4 rounded-xl items-center ${
                email.trim() && !isLoading ? "bg-coral" : "bg-coral/50"
              }`}
            >
              <Text className="text-white font-semibold text-lg">
                {isLoading ? "Signing in..." : "Continue with Email"}
              </Text>
            </Pressable>
          </View>

          {/* Footer */}
          <View className="mt-8">
            <Text className="text-center text-charcoal-light text-sm">
              Development mode - instant login.
              {"\n"}No password required.
            </Text>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
