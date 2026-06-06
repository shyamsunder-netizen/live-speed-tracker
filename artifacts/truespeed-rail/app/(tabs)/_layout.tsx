import { Slot } from 'expo-router';

/**
 * TrueSpeed Rail is a single-screen dashboard — no tab bar needed.
 * Slot renders the active child route without any navigation chrome.
 */
export default function TabLayout() {
  return <Slot />;
}
