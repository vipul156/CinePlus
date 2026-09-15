import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff, Loader2, Mail, User, UserPlus } from "lucide-react";
import { useAuth } from "../context/AuthProvider";

const Signup = () => {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({ name: "", email: "", password: "", confirmPassword: "", phoneNumber: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const update = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (form.name.trim().length < 2) {
      setError("Please enter your name.");
      return;
    }
    if (form.password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);
    try {
      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        ...(form.phoneNumber.trim() ? { phoneNumber: form.phoneNumber.trim() } : {}),
      });
      navigate("/", { replace: true });
    } catch (err) {
      setError(err?.message || "Signup failed. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-140px)] flex items-center justify-center py-10">
      <div className="w-full max-w-md">
        <div className="bg-gradient-to-r from-blue-600 to-red-600 p-[3px] rounded-3xl">
          <div className="bg-[#0c0c14] rounded-3xl p-8 sm:p-10">
            <div className="text-center mb-8">
              <h1 className="text-3xl font-bold">Create your account</h1>
              <p className="text-gray-400 mt-2">Join CinePlus and start booking</p>
            </div>

            {error && (
              <div className="mb-6 rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-300">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5" noValidate>
              <div>
                <label htmlFor="name" className="block text-sm text-gray-300 mb-2">
                  Full name
                </label>
                <div className="relative">
                  <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                  <input
                    id="name"
                    type="text"
                    autoComplete="name"
                    placeholder="Your name"
                    value={form.name}
                    onChange={update("name")}
                    className="w-full bg-[#15161f] border border-[#21232D] rounded-xl py-3 pl-11 pr-4 text-white placeholder-gray-500 outline-none focus:border-blue-500/60 transition-colors"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="email" className="block text-sm text-gray-300 mb-2">
                  Email
                </label>
                <div className="relative">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    placeholder="you@example.com"
                    value={form.email}
                    onChange={update("email")}
                    className="w-full bg-[#15161f] border border-[#21232D] rounded-xl py-3 pl-11 pr-4 text-white placeholder-gray-500 outline-none focus:border-blue-500/60 transition-colors"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="phoneNumber" className="block text-sm text-gray-300 mb-2">
                  Phone <span className="text-gray-500">(optional)</span>
                </label>
                <input
                  id="phoneNumber"
                  type="tel"
                  autoComplete="tel"
                  placeholder="+91 98765 43210"
                  value={form.phoneNumber}
                  onChange={update("phoneNumber")}
                  className="w-full bg-[#15161f] border border-[#21232D] rounded-xl py-3 px-4 text-white placeholder-gray-500 outline-none focus:border-blue-500/60 transition-colors"
                />
              </div>

              <div>
                <label htmlFor="password" className="block text-sm text-gray-300 mb-2">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="At least 8 characters"
                    value={form.password}
                    onChange={update("password")}
                    className="w-full bg-[#15161f] border border-[#21232D] rounded-xl py-3 pl-4 pr-11 text-white placeholder-gray-500 outline-none focus:border-blue-500/60 transition-colors"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="confirmPassword" className="block text-sm text-gray-300 mb-2">
                  Confirm password
                </label>
                <input
                  id="confirmPassword"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Repeat your password"
                  value={form.confirmPassword}
                  onChange={update("confirmPassword")}
                  className="w-full bg-[#15161f] border border-[#21232D] rounded-xl py-3 px-4 text-white placeholder-gray-500 outline-none focus:border-blue-500/60 transition-colors"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-gradient-to-r from-blue-600 to-red-600 text-white font-semibold rounded-full p-[3px] disabled:opacity-60"
              >
                <span className="flex w-full items-center justify-center gap-2 bg-gray-900 rounded-full p-3 px-5">
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" /> Creating account...
                    </>
                  ) : (
                    <>
                      <UserPlus className="w-4 h-4" /> Signup
                    </>
                  )}
                </span>
              </button>
            </form>

            <p className="text-center text-sm text-gray-400 mt-8">
              Already have an account?{" "}
              <Link to="/login" className="text-blue-400 hover:text-blue-300 font-medium">
                Login
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Signup;
