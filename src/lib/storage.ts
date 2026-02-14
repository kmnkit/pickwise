import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { storage } from "./firebase";

export async function uploadReceiptImage(
  userId: string,
  file: File
): Promise<string> {
  const timestamp = Date.now();
  const extension = file.name.split(".").pop();
  const path = `users/${userId}/receipts/${timestamp}.${extension}`;
  const storageRef = ref(storage, path);

  await uploadBytes(storageRef, file, {
    contentType: file.type,
  });

  return getDownloadURL(storageRef);
}
