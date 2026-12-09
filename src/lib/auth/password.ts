import "server-only";
import { compare, hash } from "bcryptjs";

export function hashPassword(password: string): Promise<string> {
  return new Promise((resolve, reject) => {
    hash(password, 12, (error, encodedPassword) => {
      if (error) {
        reject(error);
      } else if (!encodedPassword) {
        reject(new Error("Password hashing returned no result."));
      } else {
        resolve(encodedPassword);
      }
    });
  });
}

export function verifyPassword(password: string, passwordHash: string): Promise<boolean> {
  return new Promise((resolve, reject) => {
    compare(password, passwordHash, (error, matches) => {
      if (error) {
        reject(error);
      } else if (typeof matches !== "boolean") {
        reject(new Error("Password verification returned no result."));
      } else {
        resolve(matches);
      }
    });
  });
}
