import { Platform } from "react-native";

const PROD_API_URL = process.env.EXPO_PUBLIC_API_URL;

const DEV_API_URL = Platform.select({
  android: "http://10.0.2.2:5000",
  ios: "http://localhost:5000",
  default: "http://localhost:5000",
});

export const API_BASE_URL =
  PROD_API_URL && PROD_API_URL.length > 0
    ? PROD_API_URL
    : DEV_API_URL;

export const CLOUD_FUNCTION_URL =
  "https://us-central1-couple-conflict-coach.cloudfunctions.net";
