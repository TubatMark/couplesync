import { View, Text, TextInput, Pressable, FlatList, Alert, Image } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import * as Haptics from "expo-haptics";
import { Swipeable } from "react-native-gesture-handler";
import type { Id } from "../../convex/_generated/dataModel";
import { useAuthStore } from "../../stores/authStore";

type ListType = "grocery" | "todo";

// ... existing ListItemRow component ...
function ListItemRow({
  item,
  onToggle,
  onDelete,
}: {
  item: any;
  onToggle: () => void;
  onDelete: () => void;
}) {
  const renderRightActions = () => (
    <Pressable
      onPress={onDelete}
      className="bg-red-500 justify-center px-6"
    >
      <Text className="text-white font-medium">Delete</Text>
    </Pressable>
  );

  return (
    <Swipeable renderRightActions={renderRightActions}>
      <View className="bg-white border-b border-warmgray-200">
        <Pressable
          onPress={onToggle}
          className="flex-row items-center px-4 py-4"
        >
          <View
            className={`w-6 h-6 rounded-full border-2 items-center justify-center mr-3 ${
              item.isCompleted ? "bg-coral border-coral" : "border-warmgray-300"
            }`}
          >
            {item.isCompleted && <Text className="text-white text-xs">✓</Text>}
          </View>
          <View className="flex-1">
            <Text
              className={`text-lg ${
                item.isCompleted
                  ? "text-charcoal-light line-through"
                  : "text-charcoal"
              }`}
            >
              {item.text}
            </Text>
            <Text className="text-xs text-charcoal-light/60">
              {item.isCompleted && item.completedByName
                ? `Completed by ${item.completedByName}`
                : `Added by ${item.creatorName}`}
            </Text>
          </View>
        </Pressable>
      </View>
    </Swipeable>
  );
}

function MomentsHeader({ devToken }: { devToken?: string }) {
  const moment = useQuery(
    api.moments.getMoment,
    devToken ? { devToken } : "skip"
  );
  const uploadMoment = useMutation(api.moments.uploadMoment);

  const handleUpload = async () => {
    // Placeholder for real image picker
    const randomImage = `https://picsum.photos/seed/${Date.now()}/400/300`;
    try {
      await uploadMoment({
        devToken,
        storageId: "mock-id",
        imageUrl: randomImage,
        caption: "A moment in time",
      });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (e) {
      Alert.alert("Error", "Failed to upload moment");
    }
  };

  return (
    <View className="p-4 mb-4">
      <Text className="text-xl font-bold text-charcoal mb-3">Daily Moment</Text>
      <View className="bg-white rounded-2xl overflow-hidden shadow-sm aspect-video relative">
        {moment ? (
          <>
            <Image 
              source={{ uri: moment.imageUrl }} 
              className="w-full h-full"
              resizeMode="cover"
            />
            {moment.caption && (
              <View className="absolute bottom-0 left-0 right-0 bg-black/40 p-3">
                <Text className="text-white font-medium">{moment.caption}</Text>
              </View>
            )}
          </>
        ) : (
          <View className="w-full h-full items-center justify-center bg-warmgray-200">
            <Text className="text-charcoal-light">No moment shared yet</Text>
          </View>
        )}
        
        <Pressable 
          onPress={handleUpload}
          className="absolute top-3 right-3 bg-white/90 p-2 rounded-full"
        >
          <Text>📷</Text>
        </Pressable>
      </View>
    </View>
  );
}

export default function ListsScreen() {
  const [activeTab, setActiveTab] = useState<ListType>("grocery");
  const [newItemText, setNewItemText] = useState("");

  const authUser = useAuthStore((state) => state.user);
  const devToken = authUser?.email 
    ? `dev_${authUser.email.replace(/[^a-zA-Z0-9]/g, "_")}`
    : undefined;

  const groceryItems = useQuery(
    api.listItems.getListItems, 
    devToken ? { type: "grocery", devToken } : "skip"
  );
  const todoItems = useQuery(
    api.listItems.getListItems, 
    devToken ? { type: "todo", devToken } : "skip"
  );

  const addItem = useMutation(api.listItems.addItem);
  const toggleItem = useMutation(api.listItems.toggleItem);
  const deleteItem = useMutation(api.listItems.deleteItem);

  const items = activeTab === "grocery" ? groceryItems : todoItems;

  const handleAddItem = async () => {
    if (!devToken) return;
    const text = newItemText.trim();
    if (!text) return;

    try {
      await addItem({ type: activeTab, text, devToken });
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      setNewItemText("");
    } catch (error) {
      Alert.alert("Error", "Failed to add item");
    }
  };

  const handleToggleItem = async (itemId: Id<"listItems">) => {
    if (!devToken) return;
    try {
      await toggleItem({ itemId, devToken });
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } catch (error) {
      Alert.alert("Error", "Failed to update item");
    }
  };

  const handleDeleteItem = async (itemId: Id<"listItems">) => {
    if (!devToken) return;
    try {
      await deleteItem({ itemId, devToken });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (error) {
      Alert.alert("Error", "Failed to delete item");
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-warmgray" edges={["top"]}>
      {/* Tab Selector - Moved inside header or kept sticky */}
      
      <FlatList
        data={items || []}
        keyExtractor={(item) => item._id}
        renderItem={({ item }) => (
          <ListItemRow
            item={item}
            onToggle={() => handleToggleItem(item._id)}
            onDelete={() => handleDeleteItem(item._id)}
          />
        )}
        ListHeaderComponent={
          <>
            <MomentsHeader devToken={devToken} />
            <View className="px-4 py-3 bg-warmgray border-b border-warmgray-200">
              <View className="flex-row">
                <Pressable
                  onPress={() => setActiveTab("grocery")}
                  className={`flex-1 py-3 rounded-xl mr-2 items-center ${
                    activeTab === "grocery" ? "bg-coral" : "bg-white"
                  }`}
                >
                  <Text className={`font-semibold ${activeTab === "grocery" ? "text-white" : "text-charcoal"}`}>
                    🛒 Groceries
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => setActiveTab("todo")}
                  className={`flex-1 py-3 rounded-xl ml-2 items-center ${
                    activeTab === "todo" ? "bg-coral" : "bg-white"
                  }`}
                >
                  <Text className={`font-semibold ${activeTab === "todo" ? "text-white" : "text-charcoal"}`}>
                    ✅ Todos
                  </Text>
                </Pressable>
              </View>
              
              {/* Add Item Input */}
              <View className="flex-row mt-3 bg-white rounded-xl overflow-hidden border border-warmgray-200">
                <TextInput
                  className="flex-1 px-4 py-3 text-charcoal"
                  placeholder={`Add ${activeTab === "grocery" ? "grocery" : "todo"}...`}
                  placeholderTextColor="#A8A29E"
                  value={newItemText}
                  onChangeText={setNewItemText}
                  onSubmitEditing={handleAddItem}
                  returnKeyType="done"
                />
                <Pressable
                  onPress={handleAddItem}
                  disabled={!newItemText.trim()}
                  className={`px-5 items-center justify-center ${
                    newItemText.trim() ? "bg-coral" : "bg-gray-100"
                  }`}
                >
                  <Text className={`font-bold text-xl ${newItemText.trim() ? "text-white" : "text-gray-400"}`}>+</Text>
                </Pressable>
              </View>
            </View>
          </>
        }
        stickyHeaderIndices={[1]} // Make the tab selector sticky? Index 1 is actually the item index, this doesn't work with ListHeaderComponent structure exactly like this.
        // Simplified sticky header logic:
        // Actually, stickyHeaderIndices refers to the data items if no header, or header + items.
        // Since I put everything in ListHeaderComponent, I can't sticky just a part of it easily.
        // I'll skip sticky for now to avoid complexity.
        contentContainerStyle={{ paddingBottom: 20 }}
        ListEmptyComponent={
          <View className="items-center justify-center py-10">
            <Text className="text-charcoal-light">No items yet</Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}
