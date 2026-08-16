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
  const API_URL =
    import.meta.env.VITE_API_URL || "http://localhost:5000/api";

  const handleSuccess = async (credentialResponse: {
    credential?: string;
  }) => {
    try {
      if (!credentialResponse.credential) {
        throw new Error("Google credential was not returned");
      }

      const response = await axios.post(
        `${API_URL}/auth/google`,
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
    <div className="flex min-h-screen items-center justify-center bg-white">
      <div className="w-full max-w-[320px] rounded-[4px] border border-[#eeeeee] bg-white px-[18px] py-[14px]">
        {/* Login heading */}
        <h1 className="mb-[14px] text-center text-[14px] font-semibold text-[#222222]">
          Login
        </h1>

        {/* Google Login */}
        <div className="relative mb-[10px] h-[28px] overflow-hidden rounded-[4px]">
          {/* Figma-style Google button */}
          <div className="absolute inset-0 z-0 flex items-center justify-center gap-[6px] rounded-[4px] bg-[#e1f5eb] text-[9px] font-medium text-[#333333]">
            {/* Multicolor Google G */}
            <svg
              width="12"
              height="12"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                fill="#4285F4"
                d="M21.35 12.27c0-.79-.07-1.55-.2-2.27H12v4.3h5.24a4.48 4.48 0 0 1-1.94 2.94v2.45h3.14c1.84-1.69 2.91-4.18 2.91-7.42z"
              />
              <path
                fill="#34A853"
                d="M12 21.99c2.63 0 4.84-.87 6.45-2.35l-3.14-2.45c-.87.58-1.98.92-3.31.92-2.54 0-4.69-1.72-5.46-4.03H3.3v2.53A9.75 9.75 0 0 0 12 21.99z"
              />
              <path
                fill="#FBBC05"
                d="M6.54 14.08A5.86 5.86 0 0 1 6.23 12c0-.72.12-1.42.31-2.08V7.39H3.3A9.76 9.76 0 0 0 2.25 12c0 1.57.38 3.05 1.05 4.61l3.24-2.53z"
              />
              <path
                fill="#EA4335"
                d="M12 5.89c1.43 0 2.71.49 3.72 1.46l2.79-2.79C16.84 2.98 14.63 2.01 12 2.01a9.75 9.75 0 0 0-8.7 5.38l3.24 2.53C7.31 7.61 9.46 5.89 12 5.89z"
              />
            </svg>

            <span>Login with Google</span>
          </div>

          {/* Real Google authentication button */}
          <div className="absolute inset-0 z-10 flex items-center justify-center opacity-0">
            <GoogleLogin
              onSuccess={handleSuccess}
              onError={() => {
                alert("Google login failed.");
              }}
              theme="outline"
              size="small"
              text="signin_with"
              shape="rectangular"
              width="320"
            />
          </div>
        </div>

        {/* Divider */}
        <div className="mb-[10px] flex items-center gap-[7px]">
          <div className="h-px flex-1 bg-[#eeeeee]" />

          <span className="whitespace-nowrap text-[8px] text-[#b3b3b3]">
            or sign up through
          </span>

          <div className="h-px flex-1 bg-[#eeeeee]" />
        </div>

        {/* Email */}
        <input
          type="email"
          placeholder="Email ID"
          className="mb-[7px] h-[27px] w-full rounded-[4px] bg-[#f6f8f7] px-[10px] text-[9px] text-[#333333] outline-none placeholder:text-[#b7b7b7] focus:ring-1 focus:ring-[#00a63c]"
        />

        {/* Password */}
        <input
          type="password"
          placeholder="Password"
          className="mb-[9px] h-[27px] w-full rounded-[4px] bg-[#f6f8f7] px-[10px] text-[9px] text-[#333333] outline-none placeholder:text-[#b7b7b7] focus:ring-1 focus:ring-[#00a63c]"
        />

        {/* Login button */}
        <button
          type="button"
          onClick={() => {
            alert("Please use Google Login.");
          }}
          className="h-[28px] w-full rounded-[4px] bg-[#00a63c] text-[9px] font-medium text-white transition hover:bg-[#009238]"
        >
          Login
        </button>
      </div>
    </div>
  );
}