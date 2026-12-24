import { requestJson } from "../utils/http";
import { supabase } from "../utils/supabase";

async function startSession({ email, password }) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    const mappedError = new Error(error.message);
    mappedError.status = error.status;
    throw mappedError;
  }

  return data;
}

export async function registerUser({ username, email, password }) {
  return requestJson("/api/register", {
    method: "POST",
    body: JSON.stringify({ username, email, password }),
  });
}

export async function resendRegistrationCode(registrationId) {
  return requestJson("/api/register/resend", {
    method: "POST",
    body: JSON.stringify({ registrationId }),
  });
}

export async function verifyRegistration({ registrationId, email, code, password }) {
  const result = await requestJson("/api/register/verify", {
    method: "POST",
    body: JSON.stringify({ registrationId, code }),
  });

  const data = await startSession({ email, password });

  return {
    ...result,
    user: data.user ?? result.user,
    session: data.session,
  };
}

export async function loginUser({ email, password }) {
  const data = await startSession({ email, password });

  return {
    message: "User logged in successfully",
    user: data.user,
    session: data.session,
  };
}

export async function getCurrentUser() {
  const { data } = await supabase.auth.getSession();
  return data?.session?.user ?? null;
}

export async function changeUsername(username) {
  const name = username.trim();

  if (!name) {
    throw new Error("Please write a name first.");
  }

  const { data, error } = await supabase.auth.updateUser({
    data: { username: name },
  });

  if (error) throw error;

  return data?.user ?? null;
}

export async function changeRegion(region) {
  const selectedRegion = region.trim();

  if (!selectedRegion) {
    throw new Error("Please choose a region.");
  }

  const { data, error } = await supabase.auth.updateUser({
    data: { region: selectedRegion },
  });

  if (error) throw error;

  return data?.user ?? null;
}

export async function sendPasswordChangeVerification() {
  const { error } = await supabase.auth.reauthenticate();

  if (error) throw error;
}

export async function changePassword(password, nonce) {
  if (!nonce) {
    throw new Error("Verify your email code before changing your password.");
  }

  const { data, error } = await supabase.auth.updateUser(
    { password, nonce }
  );

  if (error) throw error;

  return data?.user ?? null;
}

export async function sendEmailChangeVerification(email) {
  if (!email) {
    throw new Error("Sign in before changing your email address.");
  }

  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { shouldCreateUser: false },
  });

  if (error) throw error;
}

export async function verifyEmailChangeVerification(email, token) {
  if (!email) {
    throw new Error("Sign in before changing your email address.");
  }

  const { data, error } = await supabase.auth.verifyOtp({
    email,
    token,
    type: "magiclink",
  });

  if (error) throw error;

  return data?.user ?? null;
}

export async function changeEmail(email) {
  const nextEmail = email.trim();

  if (!nextEmail) {
    throw new Error("Please enter your new email address.");
  }

  const { data, error } = await supabase.auth.updateUser({
    email: nextEmail,
  });

  if (error) throw error;

  return data?.user ?? null;
}

export function signOut() {
  return supabase.auth.signOut();
}
