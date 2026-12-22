
import { useState, type FormEvent } from "react";
import { color, font, radius } from "./design-system/tokens";
import { IconDashboard, IconEye, IconEyeOff } from "./design-system/icons";
import { Button } from "./design-system/primitives";
import { Label } from "./design-system/inputs";

type Portal = "admin" | "staff";

export function PasswordChangeScreen({
  portal,
  onComplete,
  onLogout,
}: {
  portal: Portal;
  onComplete: (newPassword: string) => Promise<void>;
  onLogout: () => Promise<void>;
}) {
  const isAdmin = portal === "admin";

  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const theme = {
    background: isAdmin ? "#F1F4F8" : "#EAF3FC",
    panel: isAdmin ? "#101E35" : "#1765A5",
    accent: isAdmin ? "#C5D2E4" : "#D8ECFF",
    button: isAdmin ? "#172B49" : "#1765A5",
    heading: isAdmin ? "#14243D" : "#164B78",
    muted: isAdmin ? "#65758C" : "#607F9D",
  };

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");

    if (password.length < 12 || password.length > 128) {
      setError("Your new password must contain between 12 and 128 characters.");
      return;
    }

    if (password !== confirmation) {
      setError("The password confirmation does not match.");
      return;
    }

    setBusy(true);

    try {
      await onComplete(password);
    } catch {
      setError("Unable to complete your password change. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 24,
        boxSizing: "border-box",
        background: theme.background,
        fontFamily: font.sans,
      }}
    >
      <main
        style={{
          width: "100%",
          maxWidth: 460,
          padding: "clamp(28px, 5vw, 48px)",
          boxSizing: "border-box",
          borderRadius: 14,
          background: "#FFFFFF",
          boxShadow: "0 12px 40px rgba(20, 40, 70, 0.10)",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            marginBottom: 32,
          }}
        >
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: 12,
              background: theme.panel,
              color: theme.accent,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <IconDashboard size={23} />
          </div>
          <div>
            <div
              style={{
                fontFamily: font.serif,
                fontSize: 21,
                fontWeight: 700,
                color: theme.heading,
              }}
            >
              GFH Corp
            </div>
            <div
              style={{
                fontSize: 10,
                letterSpacing: "0.13em",
                color: theme.muted,
              }}
            >
              HOME APPLIANCES
            </div>
          </div>
        </div>

        <div
          style={{
            display: "inline-block",
            padding: "7px 10px",
            borderRadius: 5,
            background: isAdmin ? "#E0E7F0" : "#D6EAFB",
            color: theme.heading,
            fontSize: 10,
            fontWeight: 700,
            letterSpacing: "0.1em",
            marginBottom: 18,
          }}
        >
          FIRST-TIME ACCOUNT SETUP
        </div>

        <h1
          style={{
            margin: "0 0 12px",
            fontFamily: font.serif,
            fontSize: 30,
            color: theme.heading,
          }}
        >
          Change your password
        </h1>

        <p
          style={{
            margin: "0 0 28px",
            fontSize: 13.5,
            lineHeight: 1.7,
            color: theme.muted,
          }}
        >
          Your administrator provided a temporary password. Before accessing
          the {isAdmin ? "management" : "staff"} portal, create your own
          password.
        </p>

        <form onSubmit={handleSubmit} noValidate>
          <div style={{ marginBottom: 20 }}>
            <Label htmlFor="new-employee-password">New password</Label>
            <div style={{ position: "relative" }}>
              <input
                id="new-employee-password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="new-password"
                placeholder="Enter your new password"
                style={{
                  width: "100%",
                  boxSizing: "border-box",
                  padding: "12px 44px 12px 12px",
                  border: `1.5px solid ${color.gfa100}`,
                  borderRadius: radius.control,
                  fontFamily: font.sans,
                  fontSize: 13,
                }}
              />
              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                style={{
                  position: "absolute",
                  right: 12,
                  top: "50%",
                  transform: "translateY(-50%)",
                  border: 0,
                  background: "none",
                  cursor: "pointer",
                  color: theme.muted,
                  display: "flex",
                }}
              >
                {showPassword ? <IconEyeOff /> : <IconEye />}
              </button>
            </div>
          </div>

          <div style={{ marginBottom: 12 }}>
            <Label htmlFor="confirm-employee-password">
              Confirm new password
            </Label>
            <div style={{ position: "relative" }}>
              <input
                id="confirm-employee-password"
                type={showConfirmation ? "text" : "password"}
                value={confirmation}
                onChange={(event) => setConfirmation(event.target.value)}
                autoComplete="new-password"
                placeholder="Enter your new password again"
                style={{
                  width: "100%",
                  boxSizing: "border-box",
                  padding: "12px 44px 12px 12px",
                  border: `1.5px solid ${color.gfa100}`,
                  borderRadius: radius.control,
                  fontFamily: font.sans,
                  fontSize: 13,
                }}
              />
              <button
                type="button"
                onClick={() => setShowConfirmation((value) => !value)}
                aria-label={
                  showConfirmation ? "Hide password" : "Show password"
                }
                style={{
                  position: "absolute",
                  right: 12,
                  top: "50%",
                  transform: "translateY(-50%)",
                  border: 0,
                  background: "none",
                  cursor: "pointer",
                  color: theme.muted,
                  display: "flex",
                }}
              >
                {showConfirmation ? <IconEyeOff /> : <IconEye />}
              </button>
            </div>
          </div>

          <p
            style={{
              margin: "12px 0 20px",
              color: theme.muted,
              fontSize: 11.5,
              lineHeight: 1.6,
            }}
          >
            Your password must contain at least 12 characters. Keep it private
            and do not reuse your temporary password.
          </p>

          {error && (
            <div
              role="alert"
              style={{
                marginBottom: 18,
                padding: "11px 13px",
                borderRadius: radius.control,
                background: "#FEF2F2",
                border: "1px solid #FECACA",
                color: color.statusRed,
                fontSize: 12.5,
              }}
            >
              {error}
            </div>
          )}

          <Button type="submit" disabled={busy}>
            {busy ? "Updating password..." : "Save new password"}
          </Button>
        </form>

        <div
          style={{
            marginTop: 24,
            paddingTop: 18,
            borderTop: "1px solid #E5EAF0",
            display: "flex",
            justifyContent: "center",
          }}
        >
          <button
            type="button"
            disabled={busy}
            onClick={() => void onLogout()}
            style={{
              border: 0,
              background: "none",
              color: theme.muted,
              fontSize: 12,
              cursor: busy ? "not-allowed" : "pointer",
            }}
          >
            Sign out
          </button>
        </div>
      </main>
    </div>
  );
}
