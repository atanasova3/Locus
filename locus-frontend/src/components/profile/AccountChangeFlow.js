import React, { useEffect, useState } from "react";
import { View } from "react-native";

import ChangeEmailPopup from "../ChangeEmailPopup";
import ChangePasswordPopup from "../ChangePasswordPopup";
import VerificationCodePopup from "../VerificationCodePopup";
import myProfileStyles from "../../styles/myProfileStyles";
import {
  changeEmail,
  changePassword,
  sendEmailChangeVerification,
  sendPasswordChangeVerification,
  verifyEmailChangeVerification,
} from "../../services/authService";
import { notify } from "../../utils/notify";

const styles = myProfileStyles;
const background = require("../../assets/images/background.png");

// Code check, then the new password / email form
// type: "password" | "email" | null
export default function AccountChangeFlow({ type, email, onDone }) {
  const [step, setStep] = useState("verify");
  const [status, setStatus] = useState("");
  const [passwordNonce, setPasswordNonce] = useState("");

  const sendCode = () =>
    type === "password" ? sendPasswordChangeVerification() : sendEmailChangeVerification(email);

  // New flow: send the first code
  useEffect(() => {
    if (!type) return undefined;
    let active = true;
    setStep("verify");
    setStatus("");
    setPasswordNonce("");
    sendCode().catch((error) => {
      if (active) setStatus(error?.message || "Could not send a verification code.");
    });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type, email]);

  if (!type) return null;

  const resend = async () => {
    setStatus("");
    try {
      await sendCode();
    } catch (error) {
      setStatus(error?.message || "Could not resend the verification code.");
    }
  };

  const verifyPassword = (nonce) => {
    setPasswordNonce(nonce);
    setStatus("");
    setStep("form");
  };

  const verifyEmail = async (code) => {
    setStatus("");
    try {
      await verifyEmailChangeVerification(email, code);
      setStep("form");
    } catch (error) {
      setStatus(error?.message || "Could not verify your email code.");
    }
  };

  const save = async (value) => {
    try {
      if (type === "password") {
        await changePassword(value, passwordNonce);
        notify("Password changed", "Your password was updated.");
      } else {
        await changeEmail(value);
        notify("Check your new email", "We sent a confirmation link to complete the email change.");
      }
      onDone();
    } catch (error) {
      setStatus(error?.message || "Could not save your changes.");
    }
  };

  const common = {
    backgroundImage: background,
    transparentBackground: true,
    onBack: onDone,
    statusMessage: status,
  };

  let popup;
  if (step === "verify") {
    popup = (
      <VerificationCodePopup
        {...common}
        title={type === "password" ? "Change password" : "Change e-mail"}
        subtitle={
          type === "password"
            ? "We sent you a code to your email to make sure it's you."
            : "We sent you a code to your current email to make sure it's you."
        }
        onVerify={type === "password" ? verifyPassword : verifyEmail}
        onResend={resend}
      />
    );
  } else if (type === "password") {
    popup = <ChangePasswordPopup {...common} onSave={save} />;
  } else {
    popup = <ChangeEmailPopup {...common} onSave={save} />;
  }

  return <View style={styles.accountFlowOverlay}>{popup}</View>;
}
