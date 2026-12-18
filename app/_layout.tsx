import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { KnowledgeProvider } from '../src/store';

export default function RootLayout() {
  return (
    <KnowledgeProvider>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="results" options={{ presentation: 'card', animation: 'slide_from_right' }} />
        <Stack.Screen name="expert/[id]" options={{ presentation: 'card', animation: 'slide_from_right' }} />
      </Stack>
    </KnowledgeProvider>
  );
}
