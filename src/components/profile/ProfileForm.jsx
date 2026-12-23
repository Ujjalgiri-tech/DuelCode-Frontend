import { useEffect, useRef, useState } from "react";
import { Camera, Save, Trash2, Upload } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { userService } from "../../services/userService";
import { Avatar } from "../common/Avatar";
import { Button } from "../common/Button";
import { Input } from "../common/Input";
import { Alert } from "../common/EmptyState";
import { Badge } from "../common/Badge";
import { isValidUsername, USERNAME_MESSAGE, isValidFullName, FULL_NAME_MESSAGE } from "../../utils/validation";

const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const ALLOWED_EXT = /\.(jpe?g|png|webp)$/i;

function FieldError({ message }) {
  if (!message) return null;
  return <p className="text-xs text-red-400 mt-1" role="alert">{message}</p>;
}

/**
 * Shared account profile editor used on the Profile and Settings pages.
 * All changes are confirmed by the backend and then refreshed into AuthContext.
 */
export default function ProfileForm() {
  const { user, refreshUser } = useAuth();
  const fileInputRef = useRef(null);
  const previewUrlRef = useRef(null);

  const [form, setForm] = useState({ fullName: "", username: "", phone: "", address: "" });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [removingImage, setRemovingImage] = useState(false);
  const [progress, setProgress] = useState(0);
  const [previewUrl, setPreviewUrl] = useState("");
  const [success, setSuccess] = useState("");
  const [serverError, setServerError] = useState("");

  useEffect(() => {
    if (user) {
      setForm({
        fullName: user.fullName || "",
        username: user.username || "",
        phone: user.phone || "",
        address: user.address || "",
      });
    }
  }, [user]);

  useEffect(() => () => {
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
  }, []);

  const clearMsgs = () => { setSuccess(""); setServerError(""); };

  const validate = () => {
    const e = {};
    const fullName = form.fullName.trim();
    if (!fullName) e.fullName = "Full name is required";
    else if (!isValidFullName(fullName)) e.fullName = FULL_NAME_MESSAGE;
    const uname = form.username.trim();
    if (!uname) e.username = "Username is required";
    else if (!isValidUsername(uname)) e.username = USERNAME_MESSAGE;
    const phone = form.phone.trim();
    if (phone && !/^[0-9+()\-\s]{6,30}$/.test(phone)) e.phone = "Enter a valid phone number";
    if (form.address.length > 255) e.address = "Address must not exceed 255 characters";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleChange = (e) => {
    clearMsgs();
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    if (errors[e.target.name]) setErrors((prev) => ({ ...prev, [e.target.name]: undefined }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (saving) return;
    clearMsgs();
    if (!validate()) return;
    setSaving(true);
    try {
      const payload = {
        fullName: form.fullName.trim(),
        username: form.username.trim(),
        phone: form.phone.trim(),
        address: form.address.trim(),
      };
      await userService.updateProfile(payload);
      await refreshUser();
      setSuccess("Profile saved.");
    } catch (err) {
      if (err.fieldErrors) setErrors(err.fieldErrors);
      setServerError(err.message || "Could not save profile. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const clearPreview = () => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
    setPreviewUrl("");
  };

  const handleFileSelected = async (e) => {
    clearMsgs();
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const typeOk = ALLOWED_TYPES.includes(file.type) || (!file.type && ALLOWED_EXT.test(file.name));
    if (!typeOk) {
      setErrors((prev) => ({ ...prev, image: "Use a JPG, PNG, or WebP image." }));
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setErrors((prev) => ({ ...prev, image: "Profile image must not exceed 10 MB." }));
      return;
    }
    if (file.size === 0) {
      setErrors((prev) => ({ ...prev, image: "The selected file is empty." }));
      return;
    }
    setErrors((prev) => ({ ...prev, image: undefined }));
    clearPreview();
    const objectUrl = URL.createObjectURL(file);
    previewUrlRef.current = objectUrl;
    setPreviewUrl(objectUrl);
    setUploading(true);
    setProgress(0);
    try {
      await userService.uploadAvatar(file, (evt) => {
        if (evt.total) setProgress(Math.min(100, Math.round((evt.loaded * 100) / evt.total)));
      });
      const updated = await refreshUser();
      clearPreview();
      setSuccess(`Profile image updated${updated ? "" : ""}.`);
    } catch (err) {
      clearPreview();
      setServerError(err.message || "Image upload failed. Please try again.");
    } finally {
      setUploading(false);
      setProgress(0);
    }
  };

  const handleRemoveImage = async () => {
    if (removingImage || uploading) return;
    clearMsgs();
    setRemovingImage(true);
    try {
      await userService.removeAvatar();
      await refreshUser();
      clearPreview();
      setSuccess("Profile image removed.");
    } catch (err) {
      setServerError(err.message || "Could not remove the profile image.");
    } finally {
      setRemovingImage(false);
    }
  };

  if (!user) return null;
  const displayName = user.fullName || user.username || "Your account";

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-border bg-surface p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5">
          <div className="relative w-fit">
            <Avatar src={previewUrl || user.profilePicture} name={displayName} size="2xl" className="ring-4 ring-accent-bg shadow-lg" />
            <span className="absolute bottom-1 right-1 grid h-8 w-8 place-items-center rounded-full bg-accent text-white shadow" aria-hidden="true">
              <Camera size={16} />
            </span>
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-2xl sm:text-3xl font-bold text-text-h truncate">{displayName}</h2>
            <p className="text-sm text-sub mt-1 truncate">@{user.username || "user"}</p>
            <div className="flex flex-wrap items-center gap-2 mt-2">
              <span className="text-sm text-text break-all">{user.email}</span>
              <Badge variant={user.emailVerified === false ? "rejected" : "accepted"}>
                {user.emailVerified === false ? "Email not verified" : "Email verified"}
              </Badge>
            </div>
            <div className="flex flex-wrap items-center gap-2 mt-4">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={handleFileSelected}
                aria-label="Choose a profile image"
              />
              <Button type="button" onClick={() => fileInputRef.current?.click()} loading={uploading} disabled={uploading || removingImage}>
                <Upload size={16} /> {user.profilePicture ? "Change image" : "Upload image"}
              </Button>
              {user.profilePicture && (
                <Button type="button" variant="secondary" onClick={handleRemoveImage} loading={removingImage} disabled={uploading || removingImage}>
                  <Trash2 size={16} /> Remove image
                </Button>
              )}
            </div>
            <p className="text-xs text-quiet mt-2">JPG, PNG or WebP. Maximum size 10 MB.</p>
          </div>
        </div>
        {uploading && (
          <div className="mt-4" role="status" aria-live="polite">
            <div className="flex justify-between text-xs text-sub mb-1"><span>Uploading image…</span><span>{progress}%</span></div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full bg-accent transition-all" style={{ width: `${progress}%` }} />
            </div>
          </div>
        )}
        <FieldError message={errors.image} />
      </div>

      {success && <Alert type="success">{success}</Alert>}
      {serverError && <Alert type="error">{serverError}</Alert>}

      <form onSubmit={handleSave} className="space-y-4" noValidate>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <Input label="Full name" name="fullName" value={form.fullName} onChange={handleChange} maxLength={200} required />
            <FieldError message={errors.fullName} />
          </div>
          <div>
            <Input label="Username" name="username" value={form.username} onChange={handleChange} placeholder="Letters only, max 10" maxLength={10} required />
            <FieldError message={errors.username} />
          </div>
          <div>
            <Input label="Phone number" name="phone" type="tel" autoComplete="tel" value={form.phone} onChange={handleChange} placeholder="+977 9800000000" maxLength={30} />
            <FieldError message={errors.phone} />
          </div>
          <div>
            <Input label="Email (use Change Email below)" value={user.email || ""} disabled type="email" />
          </div>
        </div>
        <div>
          <Input label="Address" name="address" autoComplete="street-address" value={form.address} onChange={handleChange} placeholder="City, country" maxLength={255} />
          <FieldError message={errors.address} />
        </div>
        <div className="flex items-center gap-3">
          <Button type="submit" loading={saving}><Save size={16} /> Save Profile</Button>
          <span className="text-xs text-quiet">Saved to your account and kept after logout.</span>
        </div>
      </form>
    </div>
  );
}
