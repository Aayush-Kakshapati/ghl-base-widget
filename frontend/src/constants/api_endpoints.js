import { API_BASE_URL } from "./env_variables";

export const API_ENDPOINTS = {
  // GHL / auth
  decryptSso: API_BASE_URL + '/ghl/sso/decrypt/',
  submitContactForm: API_BASE_URL + '/ghl/contact-form/',

  // Plans
  planList: API_BASE_URL + '/plans/list/',
  planUpgrade: API_BASE_URL + '/plans/upgrade-plan/',

  // User plan
  userPlanInfo: API_BASE_URL + '/user-plan/user-plan/',

  // Google reviews
  placeSearch: API_BASE_URL + '/google-review/places/search/',
  placeCurrent: API_BASE_URL + '/google-review/places/current/',
  placeConnect: (cid) => API_BASE_URL + `/google-review/places/${encodeURIComponent(cid)}/connect/`,
  placeDisconnect: (cid) => API_BASE_URL + `/google-review/places/${encodeURIComponent(cid)}/disconnect/`,
  placeReviews: (cid) => API_BASE_URL + `/google-review/places/${encodeURIComponent(cid)}/reviews/`,
  placeReviewsRefresh: (cid) => API_BASE_URL + `/google-review/places/${encodeURIComponent(cid)}/reviews/refresh/`,


  // Widget Settings
  widgetSettings: API_BASE_URL + "/google-review/widget-settings/",
  webWidgetData: API_BASE_URL + "/google-review/web-widget/data/",
};
