import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import { RecaptchaVerifier, signInWithPhoneNumber } from "firebase/auth";
import ReactCrop, { centerCrop, makeAspectCrop } from "react-image-crop";
import "react-image-crop/dist/ReactCrop.css";
import { useDispatch, useSelector } from "react-redux";
import PasswordStrengthMeter from "../../components/PasswordStrengthMeter";
import userService from "../../services/userService";
import authService from "../../services/authService";
import { firebaseAuth } from "../../services/firebase";
import { clearCredentials, updateUser } from "../../store/authSlice";

const sectionCard =
  "rounded-2xl border border-gray-100 bg-white p-6 shadow-sm dark:border-gray-700 dark:bg-gray-800";

const pageMotion = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.3, ease: "easeOut" },
};

function hashColor(name = "") {
  const colors = ["#534AB7", "#1D9E75", "#BA7517", "#E24B4A", "#888780"];
  const total = name.split("").reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  return colors[total % colors.length];
}

function maskPhone(phone = "") {
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 10) return phone;
  return `+91 ${digits.slice(0, 2)}****${digits.slice(-4)}`;
}

function Switch({ checked, onChange, label }) {
  return (
    <label className="flex items-center justify-between rounded-xl border border-gray-200 px-4 py-3 dark:border-gray-700">
      <span className="text-sm font-medium text-gray-800 dark:text-gray-100">
        {label}
      </span>
      <button
        type="button"
        onClick={() => onChange(!checked)}
        className={`relative h-7 w-12 rounded-full transition ${checked ? "bg-[#534AB7]" : "bg-gray-300 dark:bg-gray-600"}`}
      >
        <span
          className={`absolute left-1 top-1 h-5 w-5 rounded-full bg-white transition ${checked ? "translate-x-5" : "translate-x-0"}`}
        />
      </button>
    </label>
  );
}

function Modal({ open, title, children, onClose }) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-md rounded-2xl border border-gray-100 bg-white p-6 shadow-lg dark:border-gray-700 dark:bg-gray-800">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            {title}
          </h3>
          <button onClick={onClose} className="text-gray-500">
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export default function ProfileSettingsPage({ role = "tenant" }) {
  const dispatch = useDispatch();
  const auth = useSelector((s) => s.auth);
  const user = auth.user;
  const [profile, setProfile] = useState(user || null);
  const [nameDraft, setNameDraft] = useState(user?.name || "");
  const [editingName, setEditingName] = useState(false);
  const [savedPref, setSavedPref] = useState(false);
  const [sessions, setSessions] = useState([]);
  const [uploadProgress, setUploadProgress] = useState(0);

  const [changeEmailOpen, setChangeEmailOpen] = useState(false);
  const [newEmail, setNewEmail] = useState("");
  const [changePhoneOpen, setChangePhoneOpen] = useState(false);
  const [newPhone, setNewPhone] = useState("");
  const [phoneOtpOpen, setPhoneOtpOpen] = useState(false);
  const [phoneOtp, setPhoneOtp] = useState("");
  const [phoneFirebaseConfigured, setPhoneFirebaseConfigured] = useState(true);
  const [changePasswordOpen, setChangePasswordOpen] = useState(false);
  const phoneRecaptchaRef = useRef(null);
  const phoneConfirmationRef = useRef(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteText, setDeleteText] = useState("");
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const [cropOpen, setCropOpen] = useState(false);
  const [imageSrc, setImageSrc] = useState("");
  const [crop, setCrop] = useState();
  const [completedCrop, setCompletedCrop] = useState();
  const [rawImageElement, setRawImageElement] = useState(null);
  const [optimisticAvatar, setOptimisticAvatar] = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        const [profileRes, sessionsRes] = await Promise.all([
          userService.getProfile(),
          userService.getSessions(auth.refreshToken),
        ]);
        setProfile(profileRes.user);
        setNameDraft(profileRes.user?.name || "");
        setSessions(sessionsRes.sessions || []);
      } catch {
        // keep local auth profile fallback
      }
    };
    load();
  }, []);

  useEffect(() => {
    if (!profile?.notificationPrefs) return;
    const timer = setTimeout(async () => {
      try {
        await userService.updateProfile({
          notificationPrefs: profile.notificationPrefs,
        });
        setSavedPref(true);
        setTimeout(() => setSavedPref(false), 1200);
      } catch {
        toast.error("Could not save preferences");
      }
    }, 1000);
    return () => clearTimeout(timer);
  }, [
    profile?.notificationPrefs?.sms,
    profile?.notificationPrefs?.email,
    profile?.notificationPrefs?.push,
  ]);

  const initials = useMemo(() => {
    const n = (profile?.name || user?.name || "U").trim();
    return n
      .split(" ")
      .slice(0, 2)
      .map((x) => x[0]?.toUpperCase())
      .join("");
  }, [profile?.name, user?.name]);

  const roleSidebar = {
    tenant: ["Dashboard", "Bookings", "Rent History", "Profile"],
    owner: ["Dashboard", "Hostels", "Earnings", "Profile"],
    admin: ["Dashboard", "Owners", "Analytics", "Profile"],
  };

  const onPickImage = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setImageSrc(String(reader.result));
      setCropOpen(true);
    };
    reader.readAsDataURL(file);
  };

  const onImageLoad = (e) => {
    setRawImageElement(e.currentTarget);
    const { width, height } = e.currentTarget;
    setCrop(
      centerCrop(
        makeAspectCrop({ unit: "%", width: 70 }, 1, width, height),
        width,
        height,
      ),
    );
  };

  const getCroppedBlob = async () => {
    if (!completedCrop || !rawImageElement) return null;
    const canvas = document.createElement("canvas");
    const scaleX = rawImageElement.naturalWidth / rawImageElement.width;
    const scaleY = rawImageElement.naturalHeight / rawImageElement.height;
    canvas.width = completedCrop.width;
    canvas.height = completedCrop.height;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(
      rawImageElement,
      completedCrop.x * scaleX,
      completedCrop.y * scaleY,
      completedCrop.width * scaleX,
      completedCrop.height * scaleY,
      0,
      0,
      completedCrop.width,
      completedCrop.height,
    );

    return new Promise((resolve) => {
      canvas.toBlob(resolve, "image/webp", 0.9);
    });
  };

  const uploadCroppedAvatar = async () => {
    const blob = await getCroppedBlob();
    if (!blob) return;
    const file = new File([blob], "avatar.webp", { type: "image/webp" });
    const preview = URL.createObjectURL(file);
    setOptimisticAvatar(preview);
    setCropOpen(false);
    setUploadProgress(0);

    try {
      const res = await userService.uploadAvatar(file, (evt) => {
        if (!evt.total) return;
        setUploadProgress(Math.round((evt.loaded * 100) / evt.total));
      });
      setProfile((prev) => ({ ...prev, avatar: res.avatar }));
      dispatch(updateUser({ avatar: res.avatar }));
      toast.success("Avatar updated");
    } catch (error) {
      toast.error(error?.response?.data?.message || "Upload failed");
      setOptimisticAvatar("");
    }
  };

  const saveName = async () => {
    try {
      const res = await userService.updateProfile({ name: nameDraft });
      setProfile((p) => ({ ...p, name: res.user.name }));
      dispatch(updateUser({ name: res.user.name }));
      setEditingName(false);
      toast.success("Name updated");
    } catch {
      toast.error("Could not update name");
    }
  };

  const saveChangeEmail = async () => {
    try {
      await userService.changeEmail(newEmail);
      toast.success("Link sent to new email");
      setChangeEmailOpen(false);
      setNewEmail("");
    } catch (error) {
      toast.error(error?.response?.data?.message || "Could not change email");
    }
  };

  const saveChangePhone = async () => {
    try {
      const normalizedPhone = String(newPhone || "").startsWith("+")
        ? newPhone
        : `+91${String(newPhone || "").replace(/\D/g, "")}`;

      await userService.changePhone(normalizedPhone);

      if (!phoneRecaptchaRef.current) {
        phoneRecaptchaRef.current = new RecaptchaVerifier(
          firebaseAuth,
          "firebase-recaptcha-change-phone",
          {
            size: "invisible",
            callback: () => {
              // reCAPTCHA resolved
            },
          },
        );
      }

      const confirmation = await signInWithPhoneNumber(
        firebaseAuth,
        normalizedPhone,
        phoneRecaptchaRef.current,
      );

      phoneConfirmationRef.current = confirmation;
      setPhoneFirebaseConfigured(true);
      setChangePhoneOpen(false);
      setPhoneOtpOpen(true);
      toast.success("OTP sent to new phone via Firebase SMS");
    } catch (error) {
      console.error("Change phone error:", error);

      if (
        error?.code === "auth/configuration-not-found" ||
        error?.code === "auth/internal-error" ||
        error?.message?.includes("CONFIGURATION_NOT_FOUND") ||
        error?.message?.includes("404")
      ) {
        phoneRecaptchaRef.current = null;
        setPhoneFirebaseConfigured(false);
        setChangePhoneOpen(false);
        setPhoneOtpOpen(true);
        toast("Using alternative verification. Check your email for OTP.", {
          duration: 4000,
          icon: "ℹ️",
        });
      } else {
        toast.error(
          error?.response?.data?.message ||
            error?.message ||
            "Could not change phone",
        );
      }
    }
  };

  const verifyPhoneOtp = async () => {
    try {
      if (phoneFirebaseConfigured && phoneConfirmationRef.current) {
        const cred = await phoneConfirmationRef.current.confirm(phoneOtp);
        const idToken = await cred.user.getIdToken(true);
        await userService.verifyNewPhone({ idToken });
      } else {
        // Fallback: backend OTP verification
        await userService.verifyNewPhone(phoneOtp);
      }

      setPhoneOtpOpen(false);
      setPhoneOtp("");
      const pr = await userService.getProfile();
      setProfile(pr.user);
      dispatch(updateUser({ phone: pr.user.phone }));
      toast.success("Phone updated");
    } catch (error) {
      toast.error(
        error?.response?.data?.message ||
          error?.message ||
          "OTP verification failed",
      );
    }
  };

  const submitPasswordChange = async () => {
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }
    try {
      await authService.changePassword({
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
        refreshToken: auth.refreshToken,
      });
      toast.success("Password changed");
      setChangePasswordOpen(false);
      setPasswordForm({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
    } catch (error) {
      toast.error(
        error?.response?.data?.message || "Could not change password",
      );
    }
  };

  const logoutThisSession = async (tokenId) => {
    try {
      await userService.logoutSession(tokenId);
      setSessions((prev) => prev.filter((s) => s.tokenId !== tokenId));
      toast.success("Session logged out");
    } catch {
      toast.error("Could not logout session");
    }
  };

  const logoutOthers = async () => {
    try {
      await userService.logoutOtherSessions(auth.refreshToken);
      const sessionsRes = await userService.getSessions(auth.refreshToken);
      setSessions(sessionsRes.sessions || []);
      toast.success("Logged out all other devices");
    } catch {
      toast.error("Could not logout other devices");
    }
  };

  const downloadMyData = () => {
    const data = JSON.stringify(profile || user || {}, null, 2);
    const blob = new Blob([data], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "stayease-my-data.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  const deleteAccount = async () => {
    try {
      await userService.deleteAccount();
      toast.success(
        "Account scheduled for deletion in 30 days. Log in before then to cancel.",
      );
      dispatch(clearCredentials());
    } catch {
      toast.error("Could not schedule account deletion");
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-6 dark:bg-gray-900">
      <motion.div
        {...pageMotion}
        className="mx-auto grid w-full max-w-7xl grid-cols-1 gap-6 lg:grid-cols-[240px_1fr]"
      >
        <aside className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-gray-800">
          <p className="text-xs uppercase tracking-widest text-gray-500">
            {role} menu
          </p>
          <div className="mt-3 space-y-2">
            {(roleSidebar[role] || roleSidebar.tenant).map((item) => (
              <div
                key={item}
                className={`rounded-lg px-3 py-2 text-sm ${
                  item === "Profile"
                    ? "bg-[#534AB7]/10 font-semibold text-[#534AB7]"
                    : "text-gray-600 dark:text-gray-300"
                }`}
              >
                {item}
              </div>
            ))}
          </div>
        </aside>

        <div className="space-y-5">
          <section className={sectionCard}>
            <p className="mb-4 text-xs uppercase tracking-widest text-gray-500">
              Avatar
            </p>
            <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
              <div className="group relative">
                {optimisticAvatar || profile?.avatar ? (
                  <img
                    src={optimisticAvatar || profile?.avatar}
                    alt="avatar"
                    className="h-24 w-24 rounded-full object-cover"
                  />
                ) : (
                  <div
                    className="flex h-24 w-24 items-center justify-center rounded-full text-xl font-bold text-white"
                    style={{
                      backgroundColor: hashColor(profile?.name || user?.name),
                    }}
                  >
                    {initials}
                  </div>
                )}

                <label className="absolute inset-0 hidden cursor-pointer items-center justify-center rounded-full bg-black/50 text-xs font-semibold text-white group-hover:flex">
                  Change photo
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={onPickImage}
                  />
                </label>
              </div>
              <div className="w-full max-w-sm">
                {uploadProgress > 0 && uploadProgress < 100 && (
                  <div className="h-2 w-full rounded-full bg-gray-200 dark:bg-gray-700">
                    <div
                      className="h-2 rounded-full bg-[#534AB7]"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                )}
              </div>
            </div>
          </section>

          <section className={sectionCard}>
            <p className="mb-4 text-xs uppercase tracking-widest text-gray-500">
              Personal Info
            </p>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-gray-500">Name</p>
                  {editingName ? (
                    <input
                      value={nameDraft}
                      onChange={(e) => setNameDraft(e.target.value)}
                      className="mt-1 rounded-xl border border-gray-300 px-3 py-2 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                    />
                  ) : (
                    <p className="font-medium text-gray-900 dark:text-white">
                      {profile?.name}
                    </p>
                  )}
                </div>
                {editingName ? (
                  <div className="flex gap-2">
                    <button
                      onClick={saveName}
                      className="rounded-xl bg-[#534AB7] px-4 py-2 text-sm font-semibold text-white"
                    >
                      Save
                    </button>
                    <button
                      onClick={() => setEditingName(false)}
                      className="rounded-xl border px-4 py-2 text-sm"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setEditingName(true)}
                    className="text-sm text-[#534AB7]"
                  >
                    ✎ Edit
                  </button>
                )}
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-gray-500">Email</p>
                  <p className="font-medium text-gray-900 dark:text-white">
                    {profile?.email}
                  </p>
                </div>
                <button
                  onClick={() => setChangeEmailOpen(true)}
                  className="rounded-xl border px-4 py-2 text-sm"
                >
                  Change
                </button>
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-gray-500">Phone</p>
                  <p className="font-medium text-gray-900 dark:text-white">
                    {maskPhone(profile?.phone || "")}
                  </p>
                </div>
                <button
                  onClick={() => setChangePhoneOpen(true)}
                  className="rounded-xl border px-4 py-2 text-sm"
                >
                  Change
                </button>
              </div>
            </div>
          </section>

          <section className={sectionCard}>
            <div className="mb-4 flex items-center justify-between">
              <p className="text-xs uppercase tracking-widest text-gray-500">
                Notification Preferences
              </p>
              {savedPref && (
                <span className="text-xs font-semibold text-[#1D9E75]">
                  Saved
                </span>
              )}
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <Switch
                label="SMS"
                checked={!!profile?.notificationPrefs?.sms}
                onChange={(value) =>
                  setProfile((p) => ({
                    ...p,
                    notificationPrefs: { ...p.notificationPrefs, sms: value },
                  }))
                }
              />
              <Switch
                label="Email"
                checked={!!profile?.notificationPrefs?.email}
                onChange={(value) =>
                  setProfile((p) => ({
                    ...p,
                    notificationPrefs: { ...p.notificationPrefs, email: value },
                  }))
                }
              />
              <Switch
                label="Push"
                checked={!!profile?.notificationPrefs?.push}
                onChange={(value) =>
                  setProfile((p) => ({
                    ...p,
                    notificationPrefs: { ...p.notificationPrefs, push: value },
                  }))
                }
              />
            </div>
          </section>

          <section className={sectionCard}>
            <p className="mb-4 text-xs uppercase tracking-widest text-gray-500">
              Security
            </p>
            <div className="space-y-4">
              <button
                onClick={() => setChangePasswordOpen(true)}
                className="rounded-xl bg-[#534AB7] px-4 py-2 text-sm font-semibold text-white"
              >
                Change password
              </button>

              <div>
                <p className="mb-2 text-sm font-semibold text-gray-800 dark:text-gray-100">
                  Active sessions
                </p>
                <div className="space-y-2">
                  {sessions.map((s) => (
                    <div
                      key={s.tokenId}
                      className="flex items-center justify-between rounded-xl border border-gray-200 px-4 py-3 text-sm dark:border-gray-700"
                    >
                      <div>
                        <p className="font-medium text-gray-800 dark:text-gray-100">
                          {s.device || "Unknown device"}
                          {s.isCurrent && (
                            <span className="ml-2 rounded-full bg-green-100 px-2 py-0.5 text-xs font-semibold text-green-700">
                              Current
                            </span>
                          )}
                        </p>
                        <p className="text-xs text-gray-500">
                          {s.ip} • {new Date(s.lastActive).toLocaleString()}
                        </p>
                      </div>
                      {!s.isCurrent && (
                        <button
                          onClick={() => logoutThisSession(s.tokenId)}
                          className="text-sm text-[#E24B4A]"
                        >
                          Log out
                        </button>
                      )}
                    </div>
                  ))}
                </div>
                <button
                  onClick={logoutOthers}
                  className="mt-3 rounded-xl border border-[#E24B4A] px-4 py-2 text-sm text-[#E24B4A]"
                >
                  Log out all other devices
                </button>
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-red-300 bg-white p-6 shadow-sm dark:border-red-700 dark:bg-gray-800">
            <p className="mb-4 text-xs uppercase tracking-widest text-gray-500">
              Danger Zone
            </p>
            <div className="flex flex-wrap gap-3">
              <button
                onClick={downloadMyData}
                className="rounded-xl border px-4 py-2 text-sm"
              >
                Download my data
              </button>
              <button
                onClick={() => setDeleteOpen(true)}
                className="rounded-xl bg-[#E24B4A] px-4 py-2 text-sm font-semibold text-white"
              >
                Delete my account
              </button>
            </div>
          </section>
        </div>
      </motion.div>

      <Modal
        open={cropOpen}
        title="Crop photo"
        onClose={() => setCropOpen(false)}
      >
        {imageSrc && (
          <ReactCrop
            crop={crop}
            onChange={(_, percentCrop) => setCrop(percentCrop)}
            onComplete={(c) => setCompletedCrop(c)}
            aspect={1}
            circularCrop
          >
            <img src={imageSrc} alt="crop" onLoad={onImageLoad} />
          </ReactCrop>
        )}
        <div className="mt-4 flex justify-end gap-2">
          <button
            className="rounded-xl border px-4 py-2"
            onClick={() => setCropOpen(false)}
          >
            Cancel
          </button>
          <button
            className="rounded-xl bg-[#534AB7] px-4 py-2 font-semibold text-white"
            onClick={uploadCroppedAvatar}
          >
            Upload
          </button>
        </div>
      </Modal>

      <Modal
        open={changeEmailOpen}
        title="Change email"
        onClose={() => setChangeEmailOpen(false)}
      >
        <input
          className="w-full rounded-xl border border-gray-300 px-4 py-3 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
          placeholder="New email"
          value={newEmail}
          onChange={(e) => setNewEmail(e.target.value)}
        />
        <button
          className="mt-3 w-full rounded-xl bg-[#534AB7] px-4 py-3 font-semibold text-white"
          onClick={saveChangeEmail}
        >
          Send verification link
        </button>
      </Modal>

      <Modal
        open={changePhoneOpen}
        title="Change phone"
        onClose={() => setChangePhoneOpen(false)}
      >
        <div id="firebase-recaptcha-change-phone" className="hidden" />
        <input
          className="w-full rounded-xl border border-gray-300 px-4 py-3 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
          placeholder="+91XXXXXXXXXX"
          value={newPhone}
          onChange={(e) => setNewPhone(e.target.value)}
        />
        <button
          className="mt-3 w-full rounded-xl bg-[#534AB7] px-4 py-3 font-semibold text-white"
          onClick={saveChangePhone}
        >
          Send OTP
        </button>
      </Modal>

      <Modal
        open={phoneOtpOpen}
        title="Verify new phone"
        onClose={() => setPhoneOtpOpen(false)}
      >
        <input
          className="w-full rounded-xl border border-gray-300 px-4 py-3 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
          placeholder="Enter OTP"
          value={phoneOtp}
          onChange={(e) => setPhoneOtp(e.target.value)}
        />
        <button
          className="mt-3 w-full rounded-xl bg-[#534AB7] px-4 py-3 font-semibold text-white"
          onClick={verifyPhoneOtp}
        >
          Verify OTP
        </button>
      </Modal>

      <Modal
        open={changePasswordOpen}
        title="Change password"
        onClose={() => setChangePasswordOpen(false)}
      >
        <div className="space-y-3">
          <input
            type="password"
            className="w-full rounded-xl border border-gray-300 px-4 py-3 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
            placeholder="Current password"
            value={passwordForm.currentPassword}
            onChange={(e) =>
              setPasswordForm((p) => ({
                ...p,
                currentPassword: e.target.value,
              }))
            }
          />
          <input
            type="password"
            className="w-full rounded-xl border border-gray-300 px-4 py-3 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
            placeholder="New password"
            value={passwordForm.newPassword}
            onChange={(e) =>
              setPasswordForm((p) => ({ ...p, newPassword: e.target.value }))
            }
          />
          <PasswordStrengthMeter password={passwordForm.newPassword} />
          <input
            type="password"
            className="w-full rounded-xl border border-gray-300 px-4 py-3 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
            placeholder="Confirm new password"
            value={passwordForm.confirmPassword}
            onChange={(e) =>
              setPasswordForm((p) => ({
                ...p,
                confirmPassword: e.target.value,
              }))
            }
          />
          <button
            className="w-full rounded-xl bg-[#534AB7] px-4 py-3 font-semibold text-white"
            onClick={submitPasswordChange}
          >
            Update password
          </button>
        </div>
      </Modal>

      <Modal
        open={deleteOpen}
        title="Delete account"
        onClose={() => setDeleteOpen(false)}
      >
        <p className="text-sm text-gray-600 dark:text-gray-300">
          Type DELETE to confirm account deletion.
        </p>
        <input
          className="mt-3 w-full rounded-xl border border-gray-300 px-4 py-3 dark:border-gray-600 dark:bg-gray-700 dark:text-white"
          value={deleteText}
          onChange={(e) => setDeleteText(e.target.value)}
          placeholder="DELETE"
        />
        <button
          disabled={deleteText !== "DELETE"}
          className="mt-3 w-full rounded-xl bg-[#E24B4A] px-4 py-3 font-semibold text-white disabled:opacity-50"
          onClick={deleteAccount}
        >
          Confirm delete
        </button>
      </Modal>
    </div>
  );
}
