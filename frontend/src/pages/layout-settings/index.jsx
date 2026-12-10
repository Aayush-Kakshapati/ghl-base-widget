import { useEffect, useRef, useState } from "react";

import Card from "../../components/common/Card";
import Header from "../../components/common/Header";
import Loader from "../../components/common/Loader";
import Button from "../../components/common/Button";
import ConfirmDialog from "../../components/common/ConfirmDialog";

import { useToast } from "../../providers/toast/useToast";
import { useSSO } from "../../providers/sso/useSSO";
import { useCurrentConnectionQuery } from "../../hooks/queries";
import { apiService } from "../../services/api";

import WidgetPreview from "../widget-layouts/preveiw/WidgetPreview";
import { placeholderReviews } from "../widget-layouts/utils/placeholderReviews";

import Preference from "./components/Preference";
import Customization from "./components/Customization";
import useAccordion from "./components/accordion/useAccordion";
import AlertDialog from "../../components/common/AlertDialog";

export default function LayoutSettings({
  displayType,
  canDeleteSettings = false,
  onSettingsSaved,
  onBack,
  onSettingsDeleted,
}) {
  const [settings, setSettings] = useState(null);
  const [savedSettings, setSavedSettings] = useState(null);

  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [lastLayoutAlertOpen, setLastLayoutAlertOpen] = useState(false);
  const [saveError, setSaveError] = useState(false);

  const [activeTab, setActiveTab] = useState("customization");

  // Lifted here so the open section survives switching tabs.
  const customizationAccordion = useAccordion("colors");
  const preferencesAccordion = useAccordion("preferences");

  const settingsRef = useRef(null);
  const savedSettingsRef = useRef(null);
  const savingRef = useRef(false);

  const { sso } = useSSO();
  const { toast } = useToast();

  const { data: connectedPlace } = useCurrentConnectionQuery({
    location_id: sso?.location_id,
  });

  const [previewReviews, setPreviewReviews] = useState(placeholderReviews);

  // Fetch widget settings.
  useEffect(() => {
    if (!sso?.location_id) return;

    let active = true;

    apiService
      .getWidgetSettings(sso.location_id, displayType)
      .then((result) => {
        if (active) {
          settingsRef.current = result;
          savedSettingsRef.current = result;

          setSettings(result);
          setSavedSettings(result);
        }
      })
      .catch(() => {
        if (active) {
          toast("Failed to load widget settings", "error");
        }
      });

    return () => {
      active = false;
    };
  }, [displayType, sso?.location_id, toast]);

  // Fetch reviews for preview.
  useEffect(() => {
    if (!connectedPlace?.place_id) return;

    let active = true;

    apiService
      .getReviews(connectedPlace.place_id, sso?.location_id)
      .then((result) => {
        if (active) {
          setPreviewReviews(
            (result?.reviews || []).filter(
              (review) => review.show_review !== false,
            ),
          );
        }
      })
      .catch(() => {
        // Keep placeholder reviews.
      });

    return () => {
      active = false;
    };
  }, [connectedPlace?.place_id, sso?.location_id]);

  // Update local settings.
  const handleUpdate = (updatedFields) => {
    settingsRef.current = {
      ...settingsRef.current,
      ...updatedFields,
    };

    setSettings(settingsRef.current);
    setSaveError(false);
  };

  // Save settings.
  const handleSave = async () => {
    if (!sso?.location_id || savingRef.current || !settings || !savedSettings) {
      return;
    }

    const snapshot = settingsRef.current;

    const changedFields = Object.fromEntries(
      Object.entries(snapshot).filter(
        ([key, value]) => !Object.is(value, savedSettingsRef.current[key]),
      ),
    );

    if (
      Object.keys(changedFields).length === 0 &&
      savedSettingsRef.current.id
    ) {
      return;
    }

    savingRef.current = true;
    setSaving(true);
    setSaveError(false);

    try {
      const updated = await apiService.updateWidgetSettings(
        sso.location_id,
        changedFields,
        snapshot.display_type,
      );

      const nextSaved = {
        ...savedSettingsRef.current,
        ...updated,
      };

      savedSettingsRef.current = nextSaved;
      setSavedSettings(nextSaved);
      onSettingsSaved?.(nextSaved);

      const current = settingsRef.current;
      const nextSettings = { ...nextSaved };

      Object.keys(current).forEach((key) => {
        if (!Object.is(current[key], snapshot[key])) {
          nextSettings[key] = current[key];
        }
      });

      settingsRef.current = nextSettings;
      setSettings(nextSettings);

      toast("Widget settings saved successfully", "success");
    } catch {
      setSaveError(true);
      toast("Failed to save settings", "error");
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  // Delete saved settings.
  const handleDeleteSettings = async () => {
    if (
      !sso?.location_id ||
      !savedSettingsRef.current?.id ||
      deleting ||
      saving
    ) {
      return;
    }

    setDeleting(true);

    try {
      // This method must exist in your apiService.
      await apiService.deleteWidgetSettings(
        sso.location_id,
        settings.display_type,
      );

      toast("Widget settings deleted successfully", "success");

      settingsRef.current = null;
      savedSettingsRef.current = null;

      setSettings(null);
      setSavedSettings(null);

      onSettingsDeleted?.();
    } catch (error) {
      if (error?.message?.includes("At least one widget layout")) {
        setLastLayoutAlertOpen(true);
      } else {
        toast("Failed to delete widget settings", "error");
      }
    } finally {
      setDeleting(false);
      setConfirmDeleteOpen(false);
    }
  };

  if (!settings) {
    return (
      <div className="flex min-h-[420px] items-center justify-center p-6">
        <Loader message="Loading widget settings..." />
      </div>
    );
  }

  const hasUnsavedChanges =
    !savedSettings?.id ||
    Object.keys(settings).some(
      (key) => !Object.is(settings[key], savedSettings?.[key]),
    );

  return (
    <div>
      {/* Page Header */}
      <Header
        title="Layout Settings"
        showBackButton
        backButtonText="Back"
        backButtonDisabled={saving || deleting}
        onBackBtnClick={onBack}
        description={
          <>
            Customize your{" "}
            <span className="font-semibold capitalize text-gray-700">
              {settings.display_type?.replace("_", " ")}
            </span>{" "}
            widget. Changes appear in the preview instantly. Save them when
            you're ready to apply them.
          </>
        }
        action={
          <div className="flex w-full flex-wrap items-center justify-end gap-3 sm:w-auto">
            {savedSettings?.id && (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                className="text-red-700 hover:text-red-100 hover:bg-red-800 border border-red-500"
                disabled={deleting || saving}
                onClick={() => {
                  if (!canDeleteSettings) {
                    setLastLayoutAlertOpen(true);
                    return;
                  }
                  setConfirmDeleteOpen(true);
                }}
              >
                {deleting ? "Deleting..." : "Delete"}
              </Button>
            )}

            <Button
              type="button"
              size="sm"
              disabled={
                !hasUnsavedChanges ||
                saving ||
                deleting ||
                !connectedPlace?.place_id
              }
              onClick={handleSave}
            >
              {saving ? "Saving..." : "Save changes"}
            </Button>
          </div>
        }
      />

      {/* Main Content */}
      <div className="mt-7 grid grid-cols-1 items-start gap-7 xl:grid-cols-[380px_minmax(0,1fr)]">
        {/* Left Side */}
        <div className="space-y-5">
          {/* Tabs */}
          <Card className="overflow-hidden rounded-2xl border border-gray-200/80 bg-white p-1.5 shadow-[0_2px_12px_rgba(15,23,42,0.04)]">
            <div className="grid grid-cols-2 gap-1">
              <button
                type="button"
                onClick={() => setActiveTab("customization")}
                className={`rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                  activeTab === "customization"
                    ? "bg-gray-900 text-white shadow-sm"
                    : "text-gray-500 hover:bg-gray-50 hover:text-gray-900"
                }`}
              >
                Customization
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("preferences")}
                className={`rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                  activeTab === "preferences"
                    ? "bg-gray-900 text-white shadow-sm"
                    : "text-gray-500 hover:bg-gray-50 hover:text-gray-900"
                }`}
              >
                Preferences
              </button>
            </div>
          </Card>

          {/* Active Tab */}
          {activeTab === "preferences" ? (
            <Preference
              settings={settings}
              onUpdate={handleUpdate}
              reviewCount={connectedPlace?.rating_count}
              accordion={preferencesAccordion}
            />
          ) : (
            <Customization
              settings={settings}
              onUpdate={handleUpdate}
              accordion={customizationAccordion}
            />
          )}

          {saveError && (
            <p className="text-sm text-red-500">
              Failed to save settings. Please try again.
            </p>
          )}
        </div>

        {/* Live Preview */}
        <div className="min-w-0 xl:sticky xl:top-6">
          <Card className="overflow-hidden rounded-2xl border border-gray-200/80 bg-white p-0 shadow-[0_4px_20px_rgba(15,23,42,0.06)]">
            {/* Preview Header */}
            <div className="flex items-center justify-between gap-4 border-b border-gray-100 px-5 py-5 sm:px-6">
              <div>
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />

                  <h2 className="text-sm font-bold tracking-[-0.01em] text-gray-900">
                    Live preview
                  </h2>
                </div>

                <p className="mt-1 text-xs text-gray-400">
                  Changes appear here instantly
                </p>
              </div>

              <div className="max-w-[45%] truncate rounded-full border border-gray-200 bg-gray-50 px-3 py-1.5 text-[11px] font-semibold text-gray-600">
                {connectedPlace ? connectedPlace.title : "Sample reviews"}
              </div>
            </div>

            {/* Preview Content */}
            <div className="bg-gradient-to-br from-gray-50 via-white to-indigo-50/50 p-3 sm:p-5">
              <div className="relative min-h-[340px] overflow-hidden rounded-2xl border border-gray-200/80 bg-white p-4 shadow-[inset_0_1px_3px_rgba(15,23,42,0.04)] sm:p-6">
                <WidgetPreview
                  displayType={settings.display_type}
                  reviews={previewReviews}
                  settings={settings}
                  place={connectedPlace}
                />
              </div>
            </div>
          </Card>
        </div>
      </div>
      <ConfirmDialog
        open={confirmDeleteOpen}
        title="Delete widget settings?"
        message="Are you sure you want to delete the saved widget settings? This action cannot be undone."
        confirmText="Delete settings"
        cancelText="Cancel"
        isProcessing={deleting}
        onConfirm={handleDeleteSettings}
        onCancel={() => setConfirmDeleteOpen(false)}
      />
      {lastLayoutAlertOpen && (
        <div className="fixed bottom-4 right-4 z-50 w-full max-w-md">
          <AlertDialog
            open={lastLayoutAlertOpen}
            title="Cannot delete this layout"
            message="At least one widget layout must remain active."
            cancelText="OK"
            onCancel={() => setLastLayoutAlertOpen(false)}
          />
        </div>
      )}
    </div>
  );
}
