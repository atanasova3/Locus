import React from "react";
import ChangeEmailPopup from "../components/ChangeEmailPopup";
import { changeEmail } from "../services/authService";
import { notify } from "../utils/notify";

const backgroundImage = require("../assets/images/background.png");

export default function ChangeEmailScreen({ navigation }) {
  const saveEmail = async (email) => {
    try {
      await changeEmail(email);
      notify("Check your new email", "We sent a confirmation link to complete the email change.");
      navigation.goBack();
    } catch (error) {
      notify("Could not change your email", error?.message || "Please try again.");
    }
  };

  return (
    <ChangeEmailPopup
      backgroundImage={backgroundImage}
      onBack={() => navigation.goBack()}
      onSave={saveEmail}
    />
  );
}
