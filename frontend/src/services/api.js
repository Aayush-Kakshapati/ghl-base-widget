import { API_ENDPOINTS } from "../constants/api_endpoints";

function getHeaders() {
  return {
    Accept: "application/json",
    "Content-Type": "application/json",
  };
}

function getPlaceReviewsUrl(endpoint, placeId, locationId) {
  if (!locationId) {
    throw new Error("Location is required to load or update reviews.");
  }

  const params = new URLSearchParams({ location_id: locationId });
  return `${endpoint(placeId)}?${params}`;
}

export const apiService = {
  // Decrypt the GHL SSO key and return the basic session info.
  processSSOKey: async (key, hasLoggedRef) => {
    const res = await fetch(API_ENDPOINTS.decryptSso, {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify({ key }),
    });
    const jsonData = await res.json();
    if (hasLoggedRef && !hasLoggedRef.current) {
      hasLoggedRef.current = true;
    }
    if (!jsonData?.success) {
      throw new Error(jsonData?.message || "Failed to decrypt SSO");
    }
    if (!res.ok) {
      const text = await res.text();
      throw new Error(text || "Failed to decrypt SSO");
    }
    const data = jsonData?.data;
    return {
      username: data?.userName,
      email: data?.email,
      location_id: data?.location_id,
      location_name: data?.location_name,
      plan: data?.plan,
      provider: data?.provider,
      is_ghl_provider: data?.is_ghl_provider,
      is_free_plan: data?.is_free_plan,
      plan_upgrade_url: data?.plan_upgrade_url,
      next_plan_renew_date: data?.next_plan_renew_date,
      features: data?.features || {},
    };
  },

  submitContactForm: async (formData) => {
    try {
      const res = await fetch(API_ENDPOINTS.submitContactForm, {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify(formData),
      });
      const jsonData = await res.json();
      if (!jsonData.success) throw new Error(jsonData.message);
      if (!res.ok) throw new Error("Failed to submit contact form");
      const data = jsonData.data;
      return { data, success: true, error: null };
    } catch (e) {
      console.error(e);
      return { data: null, success: false, error: e.message };
    }
  },

  getPlanList: async (location_id) => {
    try {
      const res = await fetch(API_ENDPOINTS.planList, {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify({ location_id, provider: "GHL" }),
      });
      const data = await res.json();
      if (!data?.success)
        throw new Error(data?.message || "Failed to get plan list");

      return {
        data: data?.data,
        success: data?.success,
        error: data?.error,
      };
    } catch (e) {
      console.error(e);
      return { data: null, success: false, error: e.message };
    }
  },

  getUserPlanInfo: async (location_id) => {
    try {
      const res = await fetch(API_ENDPOINTS.userPlanInfo, {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify({ location_id }),
      });
      const data = await res.json();
      if (!data?.success)
        throw new Error(data?.message || "Failed to get user plan info");

      return {
        data: data?.data,
        success: data?.success,
        error: data?.error,
      };
    } catch (e) {
      console.error(e);
      return { data: null, success: false, error: e.message };
    }
  },

  searchPlaces: async (query) => {
    const cleanGoogleMapsUrl = (value) => {
      const match = value.match(
        /(https:\/\/www\.google\.com\/maps\/place\/[^/]+\/@-?\d+\.\d+,-?\d+\.\d+,[\d.]+z)/
      );

      return match ? match[1] : value;
    };
    const searchTerm = String(query || "").trim();
    if (!searchTerm) {
      throw new Error("Search query is required");
    }
    const params = new URLSearchParams();
    params.set("q", searchTerm);

    if (/^\d+$/.test(searchTerm)) {
      params.set("cid", searchTerm);
    } else if (/^[A-Za-z0-9_-]+$/.test(searchTerm)) {
      params.set("placeId", searchTerm);
    } else {
      params.set("q", cleanGoogleMapsUrl(searchTerm));
    }

    const response = await fetch(
      `${API_ENDPOINTS.placeSearch}?${params}`,
      {
        headers: getHeaders(),
      }
    );

    const data = await response.json();
    if (!response.ok || data?.error) {
      throw new Error(data?.error || "Failed to search places");
    }
    return data?.places || [];
  },

  connectPlace: async (place) => {
    const response = await fetch(API_ENDPOINTS.placeConnect(place.cid), {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify(place),
    });
    const data = await response.json().catch(() => null);
    if (!response.ok || data?.error) {
      const message = [
        data?.error,
        data?.detail,
      ].find(
        (value) =>
          typeof value === "string" && value.trim()
      ) || "";

      const conflictMessage =
        "This location already has a connected place";

      throw new Error(
        response.status === 409 &&
          (!message ||
            /^(conflict|conflict error)$/i.test(message.trim()))
          ? conflictMessage
          : message || "Failed to connect place"
      );
    }
    return data;
  },

  getCurrentConnection: async (locationId) => {
    const response = await fetch(
      `${API_ENDPOINTS.placeCurrent}?location_id=${encodeURIComponent(locationId)}`,
      { headers: getHeaders() }
    )
    const data = await response.json();
    if (!response.ok || data?.error) {
      throw new Error(data?.error || "Failed to load connection");
    }
    return data?.place || null;
  },

  disconnectPlace: async (cid, locationId) => {
    const response = await fetch(API_ENDPOINTS.placeDisconnect(cid), {
      method: "POST",
      headers: getHeaders(),
      body: JSON.stringify({ location: locationId }),
    });
    const data = await response.json();
    if (!response.ok || data?.error) {
      throw new Error(
        data?.error ||
          data?.detail ||
          "Failed to disconnect place"
      );
    }
    return data;
  },

  // Get all reviews for a connected place.
  getReviews: async (cid, locationId) => {
    const response = await fetch(
      getPlaceReviewsUrl(API_ENDPOINTS.placeReviews, cid, locationId),
      {
        headers: getHeaders(),
      },
    );

    const data = await response.json();

    if (!response.ok || data?.error) {
      throw new Error(
        data?.error || data?.detail || "Failed to load reviews"
      );
    }

    return data;
  },

  // Update whether a review is displayed in the public widget.
  updateReviewVisibility: async (cid, reviewId, showReview, locationId) => {
    const response = await fetch(
      getPlaceReviewsUrl(API_ENDPOINTS.placeReviews, cid, locationId),
      {
        method: "PATCH",
        headers: getHeaders(),
        body: JSON.stringify({
          review_id: reviewId,
          show_review: showReview,
        }),
      },
    );
    const data = await response.json();
    if (!response.ok || data?.error) {
      throw new Error(
        data?.error ||
          data?.detail ||
          "Failed to update review visibility"
      );
    }
    return data;
  },

  // Refresh reviews from Google.
  refreshReviews: async (cid, locationId, sortBy = "newest") => {
    const response = await fetch(
      getPlaceReviewsUrl(API_ENDPOINTS.placeReviewsRefresh, cid, locationId),
      {
        method: "POST",
        headers: getHeaders(),
        body: JSON.stringify({ sortBy }),
      }
    );

    const data = await response.json();
    if (!response.ok || data?.error) {
      throw new Error(
        data?.error ||
          data?.detail ||
          "Failed to refresh reviews"
      );
    }
    return data;
  },
  getWidgetSettings: async (locationId, displayType) => {
    try {
      const params = new URLSearchParams({
        location_id: locationId,
      });

      if (displayType) {
        params.set("display_type", displayType);
      }

      const response = await fetch(
        `${API_ENDPOINTS.widgetSettings}?${params}`,
        {
          method: "GET",
          headers: getHeaders(),
        }
      )
      const data = await response.json();
      if (!response.ok) {
        throw new Error(
          data?.detail ||
            data?.error ||
            "Failed to load widget settings"
        );
      }
      return data;
    } catch (e) {
      console.error(e);
      throw e;
    }
  },

  // getInstallation: async (locationId, widgetSettingId) => {
  //   const params = new URLSearchParams({
  //     location_id: locationId,
  //     widget_setting_id: String(widgetSettingId),
  //   });
  //
  //   const response = await fetch(
  //     `${API_ENDPOINTS.webWidgetData}?${params}`,
  //     {
  //       headers: getHeaders(),
  //     }
  //   );
  //
  //   const data = await response.json();
  //   if (!response.ok) {
  //     throw new Error(
  //       data?.error || "Failed to load webWidgetData data"
  //     );
  //   }
  //   return data;
  // },

  updateWidgetSettings: async (
    locationId,
    settings,
    displayType
  ) => {
    try {
      const response = await fetch(API_ENDPOINTS.widgetSettings, {
        method: "PATCH",
        headers: getHeaders(),
        body: JSON.stringify({
          location_id: locationId,
          ...(displayType ? { display_type: displayType } : {}),
          ...settings,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(
          data?.detail ||
            data?.error ||
            "Failed to update widget settings"
        );
      }
      return data;
    } catch (e) {
      console.error(e);
      throw e;
    }
  },

  deleteWidgetSettings: async (locationId, displayType) => {
    try {
      const response = await fetch(API_ENDPOINTS.widgetSettings, {
        method: "DELETE",
        headers: getHeaders(),
        body: JSON.stringify({
          location_id: locationId,
          display_type: displayType,
        }),
      });
      if (!response.ok) {
        const data = await response.json();
        throw new Error(
          data?.detail ||
            data?.error ||
            "Failed to delete widget settings"
        );
      }
    } catch (e) {
      console.error(e);
      throw e;
    }
  },
};
