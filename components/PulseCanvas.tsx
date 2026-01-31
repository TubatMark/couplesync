import { Canvas, Path, Circle, Paint, BlurMask } from "@shopify/react-native-skia";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import { StyleSheet, View, Dimensions } from "react-native";
import { useState, useMemo } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../convex/_generated/api";
import { useAuthStore } from "../stores/authStore";
import { usePresence } from "../hooks/usePresence";

const { width, height } = Dimensions.get("window");

interface Stroke {
  points: number[]; // Flat array [x1, y1, x2, y2...]
  color: string;
}

export default function PulseCanvas() {
  const [currentPath, setCurrentPath] = useState<string>("");
  const [currentPoints, setCurrentPoints] = useState<number[]>([]);
  
  const authUser = useAuthStore((state) => state.user);
  const devToken = authUser?.email 
    ? `dev_${authUser.email.replace(/[^a-zA-Z0-9]/g, "_")}`
    : undefined;

  const sendStroke = useMutation(api.presence.sendStroke);
  const recentStrokes = useQuery(
    api.presence.getRecentStrokes,
    devToken ? { devToken } : "skip"
  );
  
  const { sendPresence } = usePresence();

  const pan = Gesture.Pan()
    .onStart((g) => {
      setCurrentPath(`M ${g.x} ${g.y}`);
      setCurrentPoints([g.x, g.y]);
      sendPresence(true, g.x, g.y);
    })
    .onUpdate((g) => {
      setCurrentPath((prev) => `${prev} L ${g.x} ${g.y}`);
      setCurrentPoints((prev) => [...prev, g.x, g.y]);
      sendPresence(true, g.x, g.y);
    })
    .onEnd(() => {
      sendPresence(false);
      // Send the full stroke
      if (devToken && currentPoints.length > 0) {
        sendStroke({
          devToken,
          points: currentPoints,
          color: "#F87171", // Coral
        });
      }
      setCurrentPath("");
      setCurrentPoints([]);
    });

  // Convert raw points from DB to SVG paths
  const partnerPaths = useMemo(() => {
    if (!recentStrokes) return [];
    return recentStrokes.map((stroke: any) => {
      const pts = stroke.points;
      if (!pts || pts.length < 2) return null;
      
      let path = `M ${pts[0]} ${pts[1]}`;
      for (let i = 2; i < pts.length; i += 2) {
        path += ` L ${pts[i]} ${pts[i + 1]}`;
      }
      return { path, color: stroke.color, id: stroke._id };
    }).filter(Boolean);
  }, [recentStrokes]);

  return (
    <GestureDetector gesture={pan}>
      <View style={StyleSheet.absoluteFill}>
        <Canvas style={{ flex: 1 }}>
          {/* Local current stroke */}
          {currentPath !== "" && (
            <Path
              path={currentPath}
              color="#F87171"
              style="stroke"
              strokeWidth={8}
              strokeCap="round"
              strokeJoin="round"
            >
              <BlurMask blur={4} style="normal" />
            </Path>
          )}

          {/* Partner strokes */}
          {partnerPaths.map((p: any) => (
            <Path
              key={p.id}
              path={p.path}
              color={p.color}
              style="stroke"
              strokeWidth={8}
              strokeCap="round"
              strokeJoin="round"
              opacity={0.6} // Faded
            />
          ))}
        </Canvas>
      </View>
    </GestureDetector>
  );
}
