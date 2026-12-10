import { lazy } from "react";

const Dashboard = lazy(() => import("./pages/dashboard"));
const ContactUs = lazy(() => import("./pages/contact-us"));
const FAQ = lazy(() => import("./pages/faq"));
const NotFound = lazy(() => import("./pages/NotFound"));
const PlanPage = lazy(() => import("./pages/plan/plan"));

const WidgetLayoutPage = lazy(() => import("./pages/widget-layouts"));
const Installation = lazy(() => import("./pages/installation")) 

const navPages = [
    {
        path: "/custompage",
        component: Dashboard,
        label: "Dashboard",
        showInNav: true,
    },
    {
        path: "/custompage/layouts",
        component: WidgetLayoutPage,
        label: "Widget Layouts",
        showInNav: true,
    },
    {
        path: "/custompage/installation",
        component: Installation,
        label: "Installation",
        showInNav: true,
    },
    // {
    //     path: "/custompage/plans",
    //     component: PlanPage,
    //     label: "Plans",
    //     showInNav: true,
    // },
    {
        path: "/custompage/faq",
        component: FAQ,
        label: "FAQ",
        showInNav: true,
    },
    {
        path: "/custompage/contact",
        component: ContactUs,
        label: "Contact Us",
        showInNav: true,
    },
];

const otherPages = [
    {
        path: "*",
        component: NotFound,
        label: "404 Not Found",
        showInNav: false,
    },
];

export const ROUTES = navPages.concat(otherPages);