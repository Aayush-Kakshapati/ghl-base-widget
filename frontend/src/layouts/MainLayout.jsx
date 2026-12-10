import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { NavLink } from "react-router-dom";
import { MenuIcon, BadgeIcon, UserAvatarIcon } from "../constants/icons.jsx";
import { useNavigate } from "react-router-dom";
import { IMAGES } from "../constants/images.js";
import { APP_NAME } from "../constants/env_variables.js";
import { useSSO } from "../providers/sso/useSSO";
import { useUserPlan } from "../providers/userPlan/useUserPlan";
import { ROUTES } from "../Routes.jsx";
import OverlayLoader from "../components/common/OverlayLoader";

// Static navigation items (hoisted to avoid re-creating on each render)
const NAV_ITEMS = ROUTES.filter((route) => route.showInNav !== false).map(
  (route) => ({
    to: route.path,
    label: route.label,
    icon: route.icon || null,
  }),
);

function MainLayout({ children }) {
  const { sso, isLoading, error, refresh } = useSSO();
  const [userOpen, setUserOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const navigate = useNavigate();
  const userMenuRef = useRef(null);
  const userOpenRef = useRef(userOpen);
  const drawerOpenRef = useRef(drawerOpen);
  const { userPlan } = useUserPlan();

  // Disable navigation when SSO is loading or has errors
  const isNavigationDisabled = isLoading || !!error;

  // Keep refs in sync for event handlers that are attached once
  useEffect(() => {
    userOpenRef.current = userOpen;
  }, [userOpen]);
  useEffect(() => {
    drawerOpenRef.current = drawerOpen;
  }, [drawerOpen]);

  // Attach listeners once; use refs to read latest state to avoid re-subscribing
  useEffect(() => {
    function onDocClick(e) {
      if (
        userOpenRef.current &&
        userMenuRef.current &&
        !userMenuRef.current.contains(e.target)
      ) {
        setUserOpen(false);
      }
    }
    function onEsc(e) {
      if (e.key === "Escape") {
        if (userOpenRef.current) setUserOpen(false);
        if (drawerOpenRef.current) setDrawerOpen(false);
      }
    }
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onEsc);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onEsc);
    };
  }, []);

  const errorComponent = useMemo(() => {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] text-center">
        <div className="bg-red-50 border border-red-200 rounded-lg p-8 max-w-md w-full">
          <div className="text-red-600 mb-4">
            <svg
              className="w-12 h-12 mx-auto"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z"
              />
            </svg>
          </div>
          <h3 className="text-lg font-semibold text-red-800 mb-2">
            Authentication Failed
          </h3>
          <p className="text-red-600 mb-6">{error?.message}</p>
          <button
            onClick={refresh}
            className="inline-flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }, [error, refresh]);

  const overlayLoadingComponent = useMemo(() => {
    return (
      <OverlayLoader
        title="Authenticating..."
        message="Please wait while we verify your credentials."
      />
    );
  }, []);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Topbar */}
      <div className="fixed top-0 left-0 right-0 z-50 h-16 bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto h-full flex items-center justify-between px-4 sm:px-6 lg:px-8 py-2">
          <div className="flex items-center gap-3">
            <button
              className={`md:hidden ${
                isNavigationDisabled
                  ? "opacity-50 cursor-not-allowed"
                  : "text-gray-600"
              }`}
              onClick={() => !isNavigationDisabled && setDrawerOpen(true)}
              disabled={isNavigationDisabled}
              aria-label="Open navigation menu"
            >
              <MenuIcon />
            </button>
            <button
              onClick={() => !isNavigationDisabled && navigate("/custompage")}
              className={`flex items-center ${
                isNavigationDisabled ? "cursor-not-allowed opacity-50" : ""
              }`}
              disabled={isNavigationDisabled}
              aria-label="Go to dashboard"
            >
              <div className="flex items-center justify-center gap-2">
                <img
                  src={IMAGES.logo}
                  alt="Logo"
                  className="h-6 w-auto object-contain"
                  draggable={false}
                />
                <span className="text-xl font-bold">
                  {APP_NAME || "GHL App"}
                </span>
              </div>
            </button>
          </div>

          {/* Plan info and user menu */}
          {userPlan && (
            <div className="flex items-center gap-2 sm:gap-4">
              <div
                className=" sm:flex items-center gap-2 text-xs sm:text-sm text-gray-600 bg-gray-50 border border-gray-200 rounded-lg px-2 sm:px-3 py-1 max-w-[50vw] truncate"
                title={`${userPlan.plan_name} - Renew on ${userPlan.next_renew_date}`}
              >
                <BadgeIcon className="w-4 h-4 hidden sm:block" />
                <span className="truncate">{userPlan.plan_name} Plan</span>
              </div>

              <div className="relative" ref={userMenuRef}>
                <button
                  className={`flex items-center gap-2 p-1 rounded-full text-gray-700 ${
                    isNavigationDisabled
                      ? "opacity-50 cursor-not-allowed"
                      : "hover:bg-gray-100"
                  }`}
                  aria-label="Account"
                  onClick={() =>
                    !isNavigationDisabled && setUserOpen(!userOpen)
                  }
                  disabled={isNavigationDisabled}
                >
                  <UserAvatarIcon className="w-8 h-8" />
                </button>

                {/* User menu */}
                {userOpen && (
                  <div className="absolute right-0 mt-2 w-72 bg-white rounded-lg shadow-xl border border-gray-200 overflow-hidden">
                    <div className="px-4 py-3">
                      <div className="text-base font-semibold text-gray-900">
                        {sso?.username}
                      </div>
                      <div className="text-sm text-blue-600">{sso?.email}</div>
                    </div>
                    <div className="px-4 py-3 border-t">
                      <div className="text-base font-semibold text-gray-900">
                        Plan: {sso?.plan}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Sub-header navigation */}
      <div className="hidden md:block fixed top-14 left-0 right-0 z-40 h-16 bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto h-full flex items-end py-2 px-4 sm:px-6 lg:px-8">
          <nav className="flex items-center gap-2 overflow-x-auto w-full">
            {NAV_ITEMS.map((item) => {
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end
                  className={({ isActive }) =>
                    `whitespace-nowrap px-3 py-1 -mb-px border-b-2 text-sm font-medium ${
                      isActive
                        ? "text-blue-600 border-blue-600"
                        : "text-gray-700 border-transparent hover:text-gray-900 hover:border-gray-300"
                    } ${
                      isNavigationDisabled
                        ? "opacity-50 cursor-not-allowed pointer-events-none"
                        : ""
                    }`
                  }
                  onClick={(e) => isNavigationDisabled && e.preventDefault()}
                >
                  <span className="inline-flex items-center gap-2">
                    {item.label}
                  </span>
                </NavLink>
              );
            })}
          </nav>
        </div>
      </div>

      {/* Mobile drawer nav */}
      {drawerOpen && (
        <>
          <div
            className="fixed inset-0 z-40 bg-black/40 md:hidden"
            onClick={() => setDrawerOpen(false)}
          />
          <div className="fixed top-14 left-0 bottom-0 z-50 w-64 bg-white border-r border-gray-200 md:hidden">
            <div className="h-full p-3">
              <div className="text-xs uppercase text-gray-400 font-semibold mb-2">
                Navigation
              </div>
              <nav className="space-y-1">
                {NAV_ITEMS.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium ${
                        isActive
                          ? "bg-gray-100 text-gray-900"
                          : "text-gray-600 hover:bg-gray-50"
                      } ${
                        isNavigationDisabled
                          ? "opacity-50 cursor-not-allowed pointer-events-none"
                          : ""
                      }`
                    }
                    onClick={(e) => {
                      if (isNavigationDisabled) {
                        e.preventDefault();
                      } else {
                        setDrawerOpen(false);
                      }
                    }}
                  >
                    <span>{item.label}</span>
                  </NavLink>
                ))}
              </nav>
            </div>
          </div>
        </>
      )}

      {/* Main content area */}
      <div className="pt-12 md:pt-[104px]">
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          {error
            ? errorComponent
            : isLoading || !sso
              ? overlayLoadingComponent
              : children}
        </main>
      </div>
    </div>
  );
}

export default MainLayout;
