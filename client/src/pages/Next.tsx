import "./index.css";
import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FaFacebook } from "react-icons/fa";
import gasImg from "../assets/instaimage.png";
import insta from "../assets/instalogo.png";
import { login } from "../api"; // <-- add this

type BoxProps = { className?: string; children?: React.ReactNode };
function Box({ className = "", children }: BoxProps) {
  return <div className={className}>{children}</div>;
}

type HeadingProps = {
  level?: 1 | 2 | 3;
  className?: string;
  children?: React.ReactNode;
};
function Heading({ level = 1, className = "", children }: HeadingProps) {
  if (level === 2) return <h2 className={className}>{children}</h2>;
  if (level === 3) return <h3 className={className}>{children}</h3>;
  return <h1 className={className}>{children}</h1>;
}

type TextInputProps = React.InputHTMLAttributes<HTMLInputElement> & {
  label?: string;
};
function TextInput({ label, ...props }: TextInputProps) {
  return (
    <>
      {label ? <label className="sr-only">{label}</label> : null}
      <input {...props} />
    </>
  );
}

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "facebook" | "ghost";
};
function Button({
  variant = "primary",
  className = "",
  ...props
}: ButtonProps) {
  const variantClass =
    variant === "facebook"
      ? "facebook-login"
      : variant === "ghost"
      ? "btn-ghost"
      : "btn";
  return <button {...props} className={`${className} ${variantClass}`} />;
}

type RouterTextLinkProps = {
  to: string;
  className?: string;
  children?: React.ReactNode;
};
function RouterTextLink({ to, className = "", children }: RouterTextLinkProps) {
  return (
    <Link to={to} className={className}>
      {children}
    </Link>
  );
}

export default function Next() {
  const [emailOrUsername, setEmailOrUsername] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  async function handleLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    // Minimal front-end validation
    if (!emailOrUsername || !password) {
      setError("Please enter your email/username and password.");
      return;
    }

    setSubmitting(true);
    try {
      // The backend login expects email. If you want username login too,
      // either change backend to accept both, or detect here.
      // For now we'll assume the user typed an email; if not, you can map it.
      const email = emailOrUsername;
      await login(email, password); // stores token + user in localStorage

      navigate("/home"); // go to your main page
    } catch (err: any) {
      setError(err?.message || "Login failed");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Box className="login-container">
      <img src={gasImg} alt="illustration" className="left-img" />

      <Box className="login-box">
        <Box className="logo">
          <img src={insta} alt="insta" className="logo-text" />
        </Box>

        <form onSubmit={handleLogin}>
          <TextInput
            type="text"
            placeholder="Phone number, username, or email"
            value={emailOrUsername}
            onChange={(e) => setEmailOrUsername(e.currentTarget.value)}
            required
          />

          <TextInput
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.currentTarget.value)}
            required
          />

          {error ? (
            <div className="error" style={{ color: "crimson", marginTop: 8 }}>
              {error}
            </div>
          ) : null}

          <Button
            type="submit"
            className="login-btn"
            disabled={submitting}
            aria-busy={submitting}
          >
            {submitting ? "Logging in..." : "Log In"}
          </Button>
        </form>

        <Divider />

        <Box className="facebook-login">
          <Button type="button" variant="facebook" className="facebook-btn">
            <FaFacebook className="facebook-icon" />
            Log in with Facebook
          </Button>
        </Box>

        <RouterTextLink to="/forgot-password" className="forgot-password">
          Forgot password?
        </RouterTextLink>

        <p>
          Don't have an account?{" "}
          <Link to="/signup" className="signup-link">
            Sign up
          </Link>
        </p>
      </Box>
    </Box>
  );
}

function Divider({ text = "OR" }: { text?: string }) {
  return (
    <div className="divider">
      <span>{text}</span>
    </div>
  );
}
