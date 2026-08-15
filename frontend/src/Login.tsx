import { GoogleLogin } from "@react-oauth/google";
import axios from "axios";

interface LoginProps {
  onLogin: (user: {
    id: number;
    name: string;
    email: string;
    avatarUrl?: string | null;
  }) => void;
}

export default function Login({ onLogin }: LoginProps) {
  const handleSuccess = async (credentialResponse: {
    credential?: string;
  }) => {
    try {
      if (!credentialResponse.credential) {
        throw new Error("Google credential was not returned");
      }

      const response = await axios.post(
        "http://localhost:5000/api/auth/google",
        {
          credential: credentialResponse.credential,
        },
        {
          withCredentials: true,
        },
      );

      onLogin(response.data.data);
    } catch (error) {
      console.error("Google login failed:", error);
      alert("Google login failed. Please try again.");
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f7f8fc] px-4">
      <div className="w-full max-w-md rounded-2xl border border-[#e7e9ef] bg-white p-8 text-center shadow-sm">
        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#5b5ce2] text-white">
          ✉
        </div>

        <h1 className="text-2xl font-bold">Welcome to ReachInbox</h1>

        <p className="mt-2 mb-7 text-sm text-gray-500">
          Sign in to manage your email campaigns.
        </p>

        <div className="flex justify-center">
          <GoogleLogin
            onSuccess={handleSuccess}
            onError={() => {
              alert("Google login failed.");
            }}
          />
        </div>
      </div>
    </div>
  );
}