import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Check, Copy, MapPin } from "lucide-react";

import Card from "../../components/common/Card";
import Header from "../../components/common/Header";
import Loader from "../../components/common/Loader";
import { useCurrentConnectionQuery } from "../../hooks/queries";
import { useSSO } from "../../providers/sso/useSSO";
import { useToast } from "../../providers/toast/useToast";
import { apiService } from "../../services/api";

const Installation = () => {
  const { sso } = useSSO();
  const { toast } = useToast();

  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState("");

  const { data: connectedPlace, isLoading: connectionLoading } =
    useCurrentConnectionQuery({ location_id: sso?.location_id });

  useEffect(() => {
    if (!sso?.location_id) {
      setLoading(false);
      return;
    }

    let active = true;

    setLoading(true);
    setError("");

    apiService
      .getWidgetSettings(sso.location_id)
      .then((widgetSettings) => {
        if (active) setSettings(widgetSettings);
      })
      .catch((requestError) => {
        if (active) {
          setError(
            requestError.message || "Unable to load installation details.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [sso?.location_id]);

  const locationId = sso?.location_id || "";
  // const widgetSettingsId = settings?.id ? String(settings.id) : "";

  const copyValue = async (value, field) => {
    if (!value) return;

    try {
      await navigator.clipboard.writeText(value);

      setCopied(field);

      toast(
        field === "location_id"
          ? "Location ID copied"
          : "Widget Settings ID copied",
        "success",
      );

      window.setTimeout(() => {
        setCopied("");
      }, 1800);
    } catch {
      toast("Unable to copy value", "error");
    }
  };

  if (loading || connectionLoading) {
    return (
      <div className="flex min-h-[420px] items-center justify-center p-6">
        <Loader message="Loading installation details..." />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-[#f7f8fa]">
        <div className="mx-auto max-w-[1400px] ">
          <Header
            title="Installation"
            description="View the configuration values required to install your widget."
          />

          <div className="mt-7 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            {error}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <Header
        title="Installation"
        description="View the configuration values required to install your widget."
      />

      <div className="mt-7">
        <Card className="overflow-hidden rounded-2xl border border-gray-200/80 bg-white p-0 shadow-[0_4px_20px_rgba(15,23,42,0.06)]">
          {/* Card Header */}
          <div className="border-b border-gray-100 px-5 py-5 sm:px-6">
            <h2 className="text-sm font-bold text-gray-900">
              Widget configuration values
            </h2>

            <p className="mt-1 text-xs leading-5 text-gray-500">
              Use these values to connect your widget with this GHL location and
              widget configuration.
            </p>
          </div>

          {/* The widget has nothing to show until a Google place is connected */}
          {!connectedPlace ? (
            <div className="flex flex-col items-center px-6 py-10 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gray-100">
                <MapPin className="h-5 w-5 text-gray-600" />
              </div>

              <h3 className="mt-4 text-sm font-bold text-gray-900">
                Connect a Google place first
              </h3>

              <p className="mt-1 max-w-sm text-xs leading-5 text-gray-500">
                Installation details become available once a Google place is
                connected to this location.
              </p>

              <Link
                to="/custompage"
                className="mt-5 inline-flex items-center rounded-lg bg-gray-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-gray-800"
              >
                Go to Dashboard
              </Link>
            </div>
          ) : (
            <div className="space-y-6 p-5 sm:p-6">
              {/* Location ID */}
              <div>
                <label className="mb-2 block text-xs font-bold uppercase tracking-[0.08em] text-gray-500">
                  Location ID
                </label>

                <div className="flex overflow-hidden rounded-xl border border-gray-200 bg-gray-50">
                  <code className="min-w-0 flex-1 overflow-x-auto px-4 py-3 text-sm text-gray-800">
                    {locationId}
                  </code>

                  <button
                    type="button"
                    onClick={() => copyValue(locationId, "location_id")}
                    className="inline-flex shrink-0 items-center gap-2 border-l border-gray-200 bg-white px-4 text-xs font-semibold text-gray-700 transition hover:bg-gray-50"
                  >
                    {copied === "location_id" ? (
                      <>
                        <Check className="h-4 w-4 text-emerald-600" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4" />
                        Copy
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Widget Settings ID
            <div>
              <label className="mb-2 block text-xs font-bold uppercase tracking-[0.08em] text-gray-500">
                Widget ID
              </label>

              <div className="flex overflow-hidden rounded-xl border border-gray-200 bg-gray-50">
                <code className="min-w-0 flex-1 overflow-x-auto px-4 py-3 text-sm text-gray-800">
                  {widgetSettingsId}
                </code>

                <button
                  type="button"
                  onClick={() =>
                    copyValue(widgetSettingsId, "widget_settings_id")
                  }
                  className="inline-flex shrink-0 items-center gap-2 border-l border-gray-200 bg-white px-4 text-xs font-semibold text-gray-700 transition hover:bg-gray-50"
                >
                  {copied === "widget_settings_id" ? (
                    <>
                      <Check className="h-4 w-4 text-emerald-600" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" />
                      Copy
                    </>
                  )}
                </button>
              </div>
            </div> */}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};

export default Installation;
