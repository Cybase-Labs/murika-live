"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { useLocale } from "next-intl";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import {
  Briefcase,
  Building2,
  Check,
  Compass,
  HeartHandshake,
  Radio,
  RotateCcw,
  Store,
  UserRound,
} from "lucide-react";
import toast from "react-hot-toast";
import {
  DataCard,
  EmptyState,
  PageHeader,
} from "@/components/dashboard";
import {
  getCurrentUserProfile,
  updateProfile,
  UserType,
  type UpdateProfileDto,
} from "@/services/profile";
import { ApiErrorState, getApiFailure } from "@/components/dashboard/ApiErrorState";
import { isCreativeProfileType } from "@/lib/dashboard/auth";

type SettingsForm = {
  officialName: string;
  stageName: string;
  shortBio: string;
  phone: string;
  location: string;
  companyName: string;
  companyWebsite: string;
  visibility: "PUBLIC" | "HIDDEN";
  isPhonePublic: boolean;
  availability: "OPEN_TO_WORK" | "BOOKED" | "NOT_AVAILABLE" | "";
};

const emptyForm: SettingsForm = {
  officialName: "",
  stageName: "",
  shortBio: "",
  phone: "",
  location: "",
  companyName: "",
  companyWebsite: "",
  visibility: "PUBLIC",
  isPhonePublic: false,
  availability: "",
};

const fieldClassName =
  "w-full rounded-xl border border-border bg-background-elevated px-3.5 py-3 text-sm text-text outline-none transition placeholder:text-text-muted focus:border-primary/60";

function getErrorMessage(error: unknown) {
  if (isAxiosError(error)) {
    const message = error.response?.data?.message;
    if (Array.isArray(message)) return message.join(" · ");
    if (typeof message === "string" && message.trim()) return message;
  }

  return error instanceof Error ? error.message : "Something went wrong. Please try again.";
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  required = false,
  readOnly = false,
  hint,
}: {
  label: string;
  value: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  type?: string;
  required?: boolean;
  readOnly?: boolean;
  hint?: string;
}) {
  return (
    <label className="block min-w-0">
      <span className="mb-2 block text-sm font-semibold text-text-secondary">{label}</span>
      <input
        type={type}
        value={value}
        onChange={onChange ? (event) => onChange(event.target.value) : undefined}
        placeholder={placeholder}
        required={required}
        readOnly={readOnly}
        aria-readonly={readOnly || undefined}
        className={`${fieldClassName} ${readOnly ? "cursor-not-allowed text-text-muted" : ""}`}
      />
      {hint ? <span className="mt-1.5 block text-xs leading-5 text-text-muted">{hint}</span> : null}
    </label>
  );
}

function SettingsError({ message, action }: { message: string; action?: ReactNode }) {
  return (
    <EmptyState
      icon={UserRound}
      title="Settings couldn’t load"
      description={message}
      action={action}
    />
  );
}

const PROFILE_SETUP_OPTIONS: Array<{
  type: UserType;
  label: string;
  hint: string;
  icon: typeof UserRound;
}> = [
  {
    type: UserType.GUEST_USER,
    label: "Guest User",
    hint: "Watch livestreams and follow creators",
    icon: Compass,
  },
  {
    type: UserType.CLIENT,
    label: "Client User",
    hint: "Hire creatives for your projects",
    icon: Store,
  },
  {
    type: UserType.CREATIVE_ARTIST,
    label: "Creative Artist",
    hint: "Stream and sell access to your work",
    icon: Radio,
  },
  {
    type: UserType.CREATIVE_HUB,
    label: "Creative Hub",
    hint: "Run your venue, events and team",
    icon: Building2,
  },
  {
    type: UserType.CREATIVE_SUPPORTER,
    label: "Creative Supporter",
    hint: "Offer services to creative professionals",
    icon: HeartHandshake,
  },
  {
    type: UserType.CREATIVE_SUPPORTER_COMPANY,
    label: "Support Company",
    hint: "Set up your company support profile",
    icon: Briefcase,
  },
];

function ProfileSetupChooser({ locale }: { locale: string }) {
  const router = useRouter();

  const chooseType = (type: UserType) => {
    try {
      sessionStorage.setItem("selectedProfileType", type);
      localStorage.setItem("selectedProfileType", type);
    } catch {
      // Storage can be unavailable in private modes; the chooser still routes.
    }

    router.push(`/${locale}/complete-profile`);
  };

  return (
    <div className="dashboard-card-flat p-5 sm:p-6">
      <div className="max-w-2xl">
        <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-primary">
          One step left
        </p>
        <h2 className="mt-2 text-xl font-bold text-text">Finish setting up your account</h2>
        <p className="mt-1.5 text-sm leading-6 text-text-secondary">
          You’re signed in, but you don’t have a Murika profile yet. Choose how you’ll use
          Murika to unlock your profile settings — you can edit every detail later.
        </p>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {PROFILE_SETUP_OPTIONS.map(({ type, label, hint, icon: Icon }) => (
          <button
            key={type}
            type="button"
            onClick={() => chooseType(type)}
            className="group flex items-start gap-3 rounded-2xl bg-background-elevated/70 p-4 text-left transition hover:bg-background-elevated hover:shadow-[0_16px_32px_-26px_rgba(16,24,40,0.4)]"
          >
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-white!">
              <Icon className="h-[18px] w-[18px]" />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-semibold text-text">{label}</span>
              <span className="mt-0.5 block text-xs leading-5 text-text-muted">{hint}</span>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

export default function AccountSettingsPageClient() {
  const locale = useLocale();
  const queryClient = useQueryClient();
  const [form, setForm] = useState<SettingsForm>(emptyForm);
  const { data: profile, isLoading, error, refetch } = useQuery({
    queryKey: ["currentUserProfile"],
    queryFn: async () => {
      const response = await getCurrentUserProfile();
      return response.data;
    },
    retry: false,
  });
  const profileType = String(profile?.user_type || "").toUpperCase();
  const isClientProfile = ["CLIENT", "GUEST_USER"].includes(profileType);
  const isCreativeProfile = isCreativeProfileType(profileType);
  const showOrganization = [
    "CLIENT",
    "CREATIVE_SUPPORTER",
    "CREATIVE_SUPPORTER_COMPANY",
  ].includes(profileType);

  useEffect(() => {
    if (!profile) return;

    setForm({
      officialName: profile.official_name || "",
      stageName: profile.stage_name || "",
      shortBio: profile.short_bio || "",
      phone: profile.phone || "",
      location: profile.location || "",
      companyName: profile.company_name || "",
      companyWebsite: profile.company_website || "",
      visibility: profile.visibility === "HIDDEN" ? "HIDDEN" : "PUBLIC",
      isPhonePublic: Boolean(profile.isPhonePublic ?? profile.is_phone_public),
      availability: ["OPEN_TO_WORK", "BOOKED", "NOT_AVAILABLE"].includes(
        profile.availability_status
      )
        ? profile.availability_status
        : "",
    });
  }, [profile]);

  const saveProfile = useMutation({
    mutationFn: ({ profileId, payload }: { profileId: string; payload: UpdateProfileDto }) =>
      updateProfile(profileId, payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["currentUserProfile"] });
      toast.success("Settings saved");
    },
    onError: (saveError) => toast.error(getApiFailure(saveError, "your settings").message),
  });

  const updateForm = <K extends keyof SettingsForm>(key: K, value: SettingsForm[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!profile?.id) return;

    const payload: UpdateProfileDto = {
      official_name: form.officialName.trim(),
      stage_name: form.stageName.trim(),
      short_bio: form.shortBio.trim(),
      phone: form.phone.trim(),
      location: form.location.trim(),
      company_name: form.companyName.trim(),
      ...(form.companyWebsite.trim()
        ? { company_website: form.companyWebsite.trim() }
        : {}),
      visibility: form.visibility,
      isPhonePublic: form.isPhonePublic,
      ...(isCreativeProfile && form.availability
        ? { availability_status: form.availability }
        : {}),
    };

    saveProfile.mutate({ profileId: profile.id, payload });
  };

  if (isLoading) {
    return (
      <section className="space-y-5">
        <PageHeader eyebrow="Account" title="Settings" description="Manage your profile and account preferences." />
        <div className="grid gap-5 lg:grid-cols-2">
          {[0, 1, 2, 3].map((item) => (
            <div key={item} className="h-52 animate-pulse rounded-[24px] border border-border bg-background-elevated" />
          ))}
        </div>
      </section>
    );
  }

  if (error || !profile) {
    const status = isAxiosError(error) ? error.response?.status : undefined;
    const isMissingProfile = status === 404 && /profile.*(not found|does not exist)|no profile/i.test(getErrorMessage(error));
    const primaryLinkClassName =
      "inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary/90";
    const errorAction =
      status === 401 ? (
        <Link href={`/${locale}/login`} className={primaryLinkClassName}>
          Sign in
        </Link>
      ) : isMissingProfile ? (
        <Link href={`/${locale}/complete-profile`} className={primaryLinkClassName}>
          Complete profile
        </Link>
      ) : (
        <button
          type="button"
          onClick={() => void refetch()}
          className="rounded-xl border border-border bg-background-elevated px-4 py-2.5 text-sm font-semibold text-text transition hover:bg-border-subtle"
        >
          Try again
        </button>
      );

    return (
      <section className="space-y-5">
        <PageHeader eyebrow="Account" title="Settings" description="Manage your profile and account preferences." />
        {isMissingProfile ? (
          <ProfileSetupChooser locale={locale} />
        ) : status === 401 ? (
          <SettingsError
            message="Your sign-in has expired. Sign in again to manage your settings."
            action={errorAction}
          />
        ) : (
          <ApiErrorState
            error={error}
            resource="your account settings"
            onRetry={() => void refetch()}
            retrying={isLoading}
          />
        )}
      </section>
    );
  }

  return (
    <section className="space-y-5">
      <PageHeader
        eyebrow="Account"
        title="Settings"
        description="Update the profile details people see and the contact information you share."
      />

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1.35fr)_minmax(300px,0.8fr)]">
          <div className="space-y-5">
            <DataCard title="Profile details" description="These details identify you across Murika.">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field
                  label="Full name"
                  value={form.officialName}
                  onChange={(value) => updateForm("officialName", value)}
                  placeholder="Your full name"
                  required
                />
                {!isClientProfile && (
                  <Field
                    label="Display name"
                    value={form.stageName}
                    onChange={(value) => updateForm("stageName", value)}
                    placeholder="Name shown to your audience"
                  />
                )}
              </div>
              <label className="mt-4 block">
                <span className="mb-2 block text-sm font-semibold text-text-secondary">Short bio</span>
                <textarea
                  rows={4}
                  value={form.shortBio}
                  onChange={(event) => updateForm("shortBio", event.target.value)}
                  placeholder="Tell people a little about yourself."
                  className={`${fieldClassName} resize-y`}
                />
              </label>
            </DataCard>

            <DataCard title="Contact and organization" description="Choose the information you want to share.">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field
                  label="Phone number"
                  value={form.phone}
                  onChange={(value) => updateForm("phone", value)}
                  placeholder="+250 ..."
                  type="tel"
                />
                <Field
                  label="Location"
                  value={form.location}
                  onChange={(value) => updateForm("location", value)}
                  placeholder="Kigali, Rwanda"
                />
                {showOrganization ? (
                  <>
                    <Field
                      label="Company or organization"
                      value={form.companyName}
                      onChange={(value) => updateForm("companyName", value)}
                      placeholder="Organization name"
                    />
                    <Field
                      label="Website"
                      value={form.companyWebsite}
                      onChange={(value) => updateForm("companyWebsite", value)}
                      placeholder="https://example.com"
                      type="url"
                    />
                  </>
                ) : null}
              </div>
            </DataCard>

            {isCreativeProfile && (
              <div className="rounded-[24px] border border-primary/20 bg-primary/[0.06] p-4">
                <p className="text-sm font-semibold text-text">More profile tools</p>
                <p className="mt-1 text-sm leading-5 text-text-secondary">
                  Manage portfolio, skills, and profile images from your full profile.
                </p>
                <Link
                  href={`/${locale}/profile`}
                  className="mt-3 inline-flex items-center gap-2 text-sm font-bold text-primary hover:text-primary/80"
                >
                  <UserRound className="h-4 w-4" />Open profile
                </Link>
              </div>
            )}
          </div>

          <div className="space-y-5">
            <DataCard title="Profile visibility" description="Control how your public profile is shown.">
              <label className="block">
                <span className="mb-2 block text-sm font-semibold text-text-secondary">Profile visibility</span>
                <select
                  value={form.visibility}
                  onChange={(event) => updateForm("visibility", event.target.value as SettingsForm["visibility"])}
                  className={fieldClassName}
                >
                  <option value="PUBLIC">Public</option>
                  <option value="HIDDEN">Hidden</option>
                </select>
              </label>

              <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-2xl border border-border bg-background-elevated p-4">
                <input
                  type="checkbox"
                  checked={form.isPhonePublic}
                  onChange={(event) => updateForm("isPhonePublic", event.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-primary"
                />
                <span>
                  <span className="block text-sm font-semibold text-text">Show my phone on my profile</span>
                  <span className="mt-1 block text-xs leading-5 text-text-muted">
                    Your phone stays private unless you enable this.
                  </span>
                </span>
              </label>

              {isCreativeProfile ? (
                <label className="mt-4 block">
                  <span className="mb-2 block text-sm font-semibold text-text-secondary">Availability</span>
                  <select
                    value={form.availability}
                    onChange={(event) =>
                      updateForm("availability", event.target.value as SettingsForm["availability"])
                    }
                    className={fieldClassName}
                  >
                    <option value="">Not specified</option>
                    <option value="OPEN_TO_WORK">Open to work</option>
                    <option value="BOOKED">Booked</option>
                    <option value="NOT_AVAILABLE">Not available</option>
                  </select>
                </label>
              ) : null}
            </DataCard>

            <DataCard title="Account information" description="Some account details are managed separately.">
              <div className="space-y-4">
                <Field
                  label="Email address"
                  value={profile.email || ""}
                  readOnly
                  hint="Email changes are managed through account support."
                />
                <Field
                  label="Username"
                  value={profile.username || ""}
                  readOnly
                  hint="Your username is used in your profile URL and can’t be changed here."
                />
              </div>
            </DataCard>

          </div>
        </div>

        <div className="flex flex-col-reverse gap-3 border-t border-border pt-5 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={() => {
              setForm({
                officialName: profile.official_name || "",
                stageName: profile.stage_name || "",
                shortBio: profile.short_bio || "",
                phone: profile.phone || "",
                location: profile.location || "",
                companyName: profile.company_name || "",
                companyWebsite: profile.company_website || "",
                visibility: profile.visibility === "HIDDEN" ? "HIDDEN" : "PUBLIC",
                isPhonePublic: Boolean(profile.isPhonePublic ?? profile.is_phone_public),
                availability: ["OPEN_TO_WORK", "BOOKED", "NOT_AVAILABLE"].includes(
                  profile.availability_status
                )
                  ? profile.availability_status
                  : "",
              });
            }}
            disabled={saveProfile.isPending}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-background-elevated px-4 py-3 text-sm font-semibold text-text transition hover:bg-border-subtle disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RotateCcw className="h-4 w-4" />Discard changes
          </button>
          <button
            type="submit"
            disabled={saveProfile.isPending || !form.officialName.trim()}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-bold text-white transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Check className="h-4 w-4" />
            {saveProfile.isPending ? "Saving..." : "Save changes"}
          </button>
        </div>
      </form>
    </section>
  );
}
