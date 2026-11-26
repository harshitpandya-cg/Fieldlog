import { Stack } from 'expo-router';

export default function AuthLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
        contentStyle: { backgroundColor: '#0b1329' },
      }}
    >
      <Stack.Screen name="index" />
      <Stack.Screen name="inspector-login" />
      <Stack.Screen name="inspector-register" />
      <Stack.Screen name="supervisor-login" />
      <Stack.Screen name="supervisor-register" />
      <Stack.Screen name="login" />
      <Stack.Screen name="register" />
    </Stack>
  );
}
